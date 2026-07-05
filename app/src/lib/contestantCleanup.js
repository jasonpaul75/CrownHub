/**
 * Remove Firestore data tied to a contestant when they are deleted from an event.
 * Prevents orphaned score rows (?) in raw results after roster changes.
 */
import {
  collection,
  getDocs,
  writeBatch,
} from 'firebase/firestore'

const BATCH_SIZE = 400

/**
 * @returns {Promise<{ scores: number, deductions: number, areaResults: number }>}
 */
export async function deleteContestantRelatedData(db, eventId, contestantId) {
  if (!eventId || !contestantId) {
    return { scores: 0, deductions: 0, areaResults: 0 }
  }

  const [scoresSnap, deductionsSnap, areaResultsSnap] = await Promise.all([
    getDocs(collection(db, 'events', eventId, 'scores')),
    getDocs(collection(db, 'events', eventId, 'deductions')),
    getDocs(collection(db, 'events', eventId, 'areaResults')),
  ])

  const scoreRefs = scoresSnap.docs
    .filter((d) => d.data().contestantId === contestantId)
    .map((d) => d.ref)
  const deductionRefs = deductionsSnap.docs
    .filter((d) => d.data().contestantId === contestantId)
    .map((d) => d.ref)

  const areaResultUpdates = []
  for (const d of areaResultsSnap.docs) {
    const rankings = d.data().rankings || []
    if (!rankings.some((r) => r.contestantId === contestantId)) continue
    areaResultUpdates.push({
      ref: d.ref,
      rankings: rankings.filter((r) => r.contestantId !== contestantId),
    })
  }

  let batch = writeBatch(db)
  let queued = 0

  async function flush() {
    if (queued === 0) return
    await batch.commit()
    batch = writeBatch(db)
    queued = 0
  }

  for (const ref of [...scoreRefs, ...deductionRefs]) {
    batch.delete(ref)
    queued++
    if (queued >= BATCH_SIZE) await flush()
  }

  for (const { ref, rankings } of areaResultUpdates) {
    batch.update(ref, { rankings })
    queued++
    if (queued >= BATCH_SIZE) await flush()
  }

  await flush()

  return {
    scores: scoreRefs.length,
    deductions: deductionRefs.length,
    areaResults: areaResultUpdates.length,
  }
}

/**
 * @returns {Promise<Set<string>>} Valid contestant document IDs for the event.
 */
export async function loadContestantIdSet(db, eventId) {
  const snap = await getDocs(collection(db, 'events', eventId, 'contestants'))
  return new Set(snap.docs.map((d) => d.id))
}

export async function assertContestantInEvent(db, eventId, contestantId) {
  if (!contestantId) {
    throw new Error('Contestant is required.')
  }
  const ids = await loadContestantIdSet(db, eventId)
  if (!ids.has(contestantId)) {
    throw new Error(
      'This contestant is no longer in the event roster. Refresh the page and score the current contestant list.'
    )
  }
}
