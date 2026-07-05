/**
 * Persist judge criterion scores under events/{eventId}/scores.
 * Keeps payloads aligned with JudgeEventScore / StationJudgeScore setDoc shapes.
 */
import { doc, setDoc, writeBatch } from 'firebase/firestore'
import { getCriteriaList } from '../criteriaUtils'
import { assertContestantInEvent, loadContestantIdSet } from './contestantCleanup'

const BATCH_SIZE = 400

export function judgeScoreDocId(judgeId, contestantId, areaId) {
  return `${judgeId}_${contestantId}_${areaId}`
}

export function buildJudgeScorePayload({
  contestantId,
  areaId,
  area,
  judgeId,
  judgeEmail,
  scoresState,
  commentsState,
  minScore,
}) {
  const key = `${contestantId}_${areaId}`
  const saved = scoresState[key] || {}
  const criteria = getCriteriaList(area)
  const criterionScores = {}
  criteria.forEach((cr) => {
    criterionScores[cr.name] = saved[cr.name] ?? minScore
  })
  const comment = ((commentsState[key] || '').trim()) || null
  return {
    judgeId,
    judgeEmail: judgeEmail ?? null,
    contestantId,
    areaId,
    scores: criterionScores,
    comment,
    updatedAt: new Date().toISOString(),
  }
}

export async function persistOneJudgeContestantScores(db, {
  eventId,
  judgeId,
  judgeEmail,
  contestant,
  areaId,
  area,
  scoresState,
  commentsState,
  minScore,
}) {
  if (!contestant?.id) {
    throw new Error('Contestant is required.')
  }
  await assertContestantInEvent(db, eventId, contestant.id)

  const docId = judgeScoreDocId(judgeId, contestant.id, areaId)
  const ref = doc(db, 'events', eventId, 'scores', docId)
  const payload = buildJudgeScorePayload({
    contestantId: contestant.id,
    areaId,
    area,
    judgeId,
    judgeEmail,
    scoresState,
    commentsState,
    minScore,
  })
  await setDoc(ref, payload)
}

/**
 * Writes Firestore scores docs for every contestant in listForArea (same list used to finalize rankings).
 */
export async function persistAllJudgeContestantsForArea(db, {
  eventId,
  judgeId,
  judgeEmail,
  contestantsToPersist,
  areaId,
  area,
  scoresState,
  commentsState,
  minScore,
}) {
  if (!area) return

  const validIds = await loadContestantIdSet(db, eventId)
  const requested = (contestantsToPersist || []).filter((c) => c?.id)
  const list = requested.filter((c) => validIds.has(c.id))
  if (list.length === 0) return
  if (list.length < requested.length) {
    throw new Error(
      'The contestant roster changed. Refresh the page before submitting scores.'
    )
  }

  let batch = writeBatch(db)
  let queued = 0

  async function flush() {
    if (queued === 0) return
    await batch.commit()
    batch = writeBatch(db)
    queued = 0
  }

  for (const c of list) {
    const docId = judgeScoreDocId(judgeId, c.id, areaId)
    const ref = doc(db, 'events', eventId, 'scores', docId)
    batch.set(ref, buildJudgeScorePayload({
      contestantId: c.id,
      areaId,
      area,
      judgeId,
      judgeEmail,
      scoresState,
      commentsState,
      minScore,
    }))
    queued++
    if (queued >= BATCH_SIZE) await flush()
  }
  await flush()
}
