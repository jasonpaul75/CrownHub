import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import {
  doc, getDoc, collection, getDocs, setDoc,
} from 'firebase/firestore'
import { signInAnonymously } from 'firebase/auth'
import { auth, db, functions, httpsCallable } from '../firebase'
import JudgeDimControl from '../components/JudgeDimControl'
import { getCriteriaList, computeAreaScoreTotal } from '../criteriaUtils'

export default function StationJudgeScore() {
  const { eventId, judgeId } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('t')

  const [registered, setRegistered] = useState(false)
  const [registerError, setRegisterError] = useState('')
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [scores, setScores] = useState({})
  const [comments, setComments] = useState({})
  const [finishedAreas, setFinishedAreas] = useState(new Set())
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAreaId, setSelectedAreaId] = useState(null)
  const [showCompletionView, setShowCompletionView] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [judges, setJudges] = useState([])
  const [divisions, setDivisions] = useState([])
  const [returnedToMissedScores, setReturnedToMissedScores] = useState(false)

  const currentJudge = judges.find((j) => j.id === judgeId)
  const judgeEmail = (currentJudge?.email || '').toLowerCase() || null
  const judgeName = currentJudge?.name || 'Judge'

  const register = useCallback(async () => {
    if (!token || !eventId || !judgeId) {
      setRegisterError('Invalid link. Ask the director for a new station link.')
      return
    }
    try {
      if (!auth.currentUser?.isAnonymous) {
        await signInAnonymously(auth)
      }
      const registerStation = httpsCallable(functions, 'registerStation')
      await registerStation({ token })
      setRegistered(true)
    } catch (err) {
      setRegisterError(err.message || err.code || 'Could not activate station.')
    }
  }, [token, eventId, judgeId])

  useEffect(() => {
    if (!token || !eventId || !judgeId) {
      setLoading(false)
      return
    }
    register()
  }, [token, eventId, judgeId, register])

  useEffect(() => {
    if (!registered || !eventId || !judgeId) return
    async function load() {
      try {
        const eventSnap = await getDoc(doc(db, 'events', eventId))
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })

        const [contestantsSnap, areasSnap, scoresSnap, areaResultsSnap, judgesSnap, divisionsSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'scores')),
          getDocs(collection(db, 'events', eventId, 'areaResults')),
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'divisions')),
        ])
        setJudges(judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))

        const contList = contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        contList.sort((a, b) => {
          const aNum = a.number != null && a.number !== '' ? parseFloat(a.number) : null
          const bNum = b.number != null && b.number !== '' ? parseFloat(b.number) : null
          if (aNum != null && bNum != null) return aNum - bNum
          if (aNum != null) return -1
          if (bNum != null) return 1
          return (a.name || '').localeCompare(b.name || '')
        })
        setContestants(contList)
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))

        const judgeScores = {}
        const judgeComments = {}
        scoresSnap.docs.forEach((d) => {
          const data = d.data()
          if (data.judgeId === judgeId) {
            const key = `${data.contestantId}_${data.areaId}`
            judgeScores[key] = data.scores || {}
            if (data.comment) judgeComments[key] = data.comment
          }
        })
        setScores(judgeScores)
        setComments(judgeComments)

        const finished = new Set()
        areaResultsSnap.docs.forEach((d) => {
          const data = d.data()
          if (data.judgeId === judgeId) finished.add(data.areaId)
        })
        setFinishedAreas(finished)
      } catch (e) {
        setMessage(e.message || 'Could not load event.')
      }
      setLoading(false)
    }
    load()
  }, [registered, eventId, judgeId])

  const sortedAreas = [...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const divisionOrderMap = Object.fromEntries(
    [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d, i) => [d.id, i])
  )
  const judgeDivisionIds = currentJudge?.divisionIds
  const baseList = selectedAreaId
    ? contestants.filter((c) => {
        const area = areas.find((a) => a.id === selectedAreaId)
        const competesInArea = area?.mandatory !== false || (c.areaIds || []).includes(selectedAreaId)
        const inJudgeDivision = !judgeDivisionIds?.length || (c.divisionId && judgeDivisionIds.includes(c.divisionId))
        return competesInArea && inJudgeDivision
      })
    : contestants
  const contestantsToScore = [...baseList].sort((a, b) => {
    const aDivOrder = a.divisionId != null ? (divisionOrderMap[a.divisionId] ?? 999) : 999
    const bDivOrder = b.divisionId != null ? (divisionOrderMap[b.divisionId] ?? 999) : 999
    if (aDivOrder !== bDivOrder) return aDivOrder - bDivOrder
    const aOrder = a.order ?? 999
    const bOrder = b.order ?? 999
    if (aOrder !== bOrder) return aOrder - bOrder
    const aNum = a.number != null && a.number !== '' ? parseFloat(a.number) : null
    const bNum = b.number != null && b.number !== '' ? parseFloat(b.number) : null
    if (aNum != null && bNum != null) return aNum - bNum
    if (aNum != null) return -1
    if (bNum != null) return 1
    return (a.name || '').localeCompare(b.name || '')
  })

  const currentContestant = contestantsToScore[currentIndex] || null
  const minScore = parseFloat(event?.scoringMin) || 0.1
  const maxScore = parseFloat(event?.scoringMax) || 10
  const step = 0.1

  function isCriterionComplete(val) {
    return val != null && parseFloat(val) > minScore
  }

  function getContestantCompletion(contestantId) {
    let completedCount = 0
    let totalCount = 0
    for (const area of areas) {
      const criteria = getCriteriaList(area)
      for (const cr of criteria) {
        totalCount++
        const key = `${contestantId}_${area.id}`
        const areaScores = scores[key] || {}
        const val = areaScores[cr.name] ?? minScore
        if (isCriterionComplete(val)) completedCount++
      }
    }
    return { completedCount, totalCount, complete: totalCount > 0 && completedCount === totalCount }
  }

  function getContestantsForArea(areaId) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return []
    return contestants.filter((c) => {
      const competesInArea = area.mandatory !== false || (c.areaIds || []).includes(areaId)
      const inJudgeDivision = !judgeDivisionIds?.length || (c.divisionId && judgeDivisionIds.includes(c.divisionId))
      return competesInArea && inJudgeDivision
    })
  }

  function getAreaCompletion(areaId) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return { complete: false, completeContestants: [], incompleteContestants: [] }
    const criteria = getCriteriaList(area)
    const completeContestants = []
    const incompleteContestants = []
    const list = areaId === selectedAreaId ? contestantsToScore : getContestantsForArea(areaId)
    for (const c of list) {
      const key = `${c.id}_${areaId}`
      const areaScores = scores[key] || {}
      const allComplete = criteria.every((cr) => isCriterionComplete(areaScores[cr.name] ?? minScore))
      if (allComplete) completeContestants.push(c)
      else incompleteContestants.push(c)
    }
    return {
      complete: incompleteContestants.length === 0,
      completeContestants,
      incompleteContestants,
    }
  }

  function updateScore(contestantId, areaId, criterion, value) {
    const key = `${contestantId}_${areaId}`
    setScores((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [criterion]: value },
    }))
  }

  function updateComment(contestantId, areaId, value) {
    const key = `${contestantId}_${areaId}`
    setComments((prev) => ({ ...prev, [key]: value }))
  }

  async function saveScoresForContestantAndArea(contestantId, areaId) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return
    setSaving(true)
    setMessage('')
    try {
      const key = `${contestantId}_${areaId}`
      const saved = scores[key] || {}
      const criteria = getCriteriaList(area)
      const criterionScores = {}
      criteria.forEach((cr) => {
        criterionScores[cr.name] = saved[cr.name] ?? minScore
      })
      const comment = (comments[key] || '').trim() || null
      const docId = `${judgeId}_${contestantId}_${areaId}`
      await setDoc(doc(db, 'events', eventId, 'scores', docId), {
        judgeId,
        judgeEmail,
        contestantId,
        areaId,
        scores: criterionScores,
        comment,
        updatedAt: new Date().toISOString(),
      })
      setMessage('Scores saved.')
      if (selectedAreaId) {
        const status = getAreaCompletion(areaId)
        if (status.complete) {
          setReturnedToMissedScores(false)
          setShowCompletionView(true)
        } else if (returnedToMissedScores && status.incompleteContestants.length > 0) {
          const next = status.incompleteContestants[0]
          const idx = contestantsToScore.findIndex((c) => c.id === next.id)
          setCurrentIndex(idx >= 0 ? idx : 0)
        } else if (currentIndex < contestantsToScore.length - 1) {
          setCurrentIndex((i) => i + 1)
        } else {
          setReturnedToMissedScores(false)
          setShowCompletionView(true)
        }
      } else if (currentIndex < contestantsToScore.length - 1) {
        setCurrentIndex((i) => i + 1)
      } else {
        setShowCompletionView(true)
      }
    } catch (err) {
      setMessage(err.message || 'Could not save scores.')
    }
    setSaving(false)
  }

  async function finishScoringForArea(areaId, onSuccess) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return
    const status = getAreaCompletion(areaId)
    if (!status.complete) {
      setMessage(`Cannot finalize ${area.name}: some contestants still need scores.`)
      return
    }
    setSaving(true)
    setMessage('')
    try {
      const rankings = []
      const listForArea = areaId === selectedAreaId ? contestantsToScore : getContestantsForArea(areaId)
      for (const c of listForArea) {
        const key = `${c.id}_${areaId}`
        const areaScores = scores[key] || {}
        const total = computeAreaScoreTotal(areaScores, area, minScore)
        rankings.push({
          contestantId: c.id,
          contestantName: c.name ?? '',
          contestantNumber: c.number ?? '',
          totalScore: Math.round(total * 100) / 100,
        })
      }
      rankings.sort((a, b) => b.totalScore - a.totalScore)
      rankings.forEach((r, i) => { r.rank = i + 1 })

      const recheck = getAreaCompletion(areaId)
      if (!recheck.complete) {
        setMessage(`Cannot finalize: scores changed. Please complete all contestants and try again.`)
        setSaving(false)
        return
      }

      const docId = `${areaId}_${judgeId}`
      await setDoc(doc(db, 'events', eventId, 'areaResults', docId), {
        areaId,
        areaName: area.name ?? '',
        judgeId,
        judgeEmail: judgeEmail ?? '',
        judgeName: judgeName ?? '',
        rankings,
        finalizedAt: new Date().toISOString(),
      })
      setFinishedAreas((prev) => new Set([...prev, areaId]))
      setMessage(`Scores for ${area.name} submitted to director.`)
      onSuccess?.()
    } catch (err) {
      setMessage(err.message || 'Could not submit scores.')
    }
    setSaving(false)
  }

  const btnStyle = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 16 }
  const btnSecondary = { padding: '8px 16px', background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }
  const pageWrapper = { position: 'relative', minHeight: '100vh', color: '#fff' }
  const bgLayer = {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: 'url(/crown-hub-bg.png)',
    backgroundSize: '150%',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    opacity: 0.5,
    zIndex: 0,
  }
  const contentBase = { position: 'relative', zIndex: 1, padding: 24 }

  if (!token) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <div style={{ maxWidth: 480, width: '100%', margin: '0 auto', background: 'rgba(80,60,120,0.5)', borderRadius: 16, padding: 'clamp(16px, 5vw, 32px)', border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(12px)', textAlign: 'center', color: '#fff' }}>
          <h1 style={{ margin: '0 0 16px 0', color: '#fff' }}>Judge station</h1>
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Ask the director for the station link. They can generate it from the event&apos;s Judges section.</p>
        </div>
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  if (registerError && !registered) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <div style={{ maxWidth: 480, width: '100%', margin: '0 auto', background: 'rgba(80,60,120,0.5)', borderRadius: 16, padding: 'clamp(16px, 5vw, 32px)', border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(12px)', textAlign: 'center', color: '#fff' }}>
          <h1 style={{ margin: '0 0 16px 0', color: '#fff' }}>Could not activate</h1>
          <p style={{ color: 'rgba(255,200,200,0.95)', margin: '0 0 24px 0' }}>{registerError}</p>
          <button onClick={register} style={btnStyle}>Try again</button>
        </div>
        </div>
      </div>
    )
  }

  if (loading || !registered) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <div style={{ padding: 48, textAlign: 'center', color: '#fff' }}>Loading…</div>
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  if (!event) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <div style={{ maxWidth: 480, margin: '0 auto', background: 'rgba(80,60,120,0.5)', borderRadius: 16, padding: 32, textAlign: 'center', border: '1px solid rgba(201,162,39,0.5)', color: '#fff' }}>
          <h1 style={{ margin: '0 0 16px 0', color: '#fff' }}>Event not found</h1>
        </div>
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  const selectedArea = selectedAreaId ? areas.find((a) => a.id === selectedAreaId) : null
  const isSelectedAreaFinalized = selectedAreaId ? finishedAreas.has(selectedAreaId) : false

  if (!selectedAreaId && areas.length > 0 && contestants.length > 0) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={{ ...contentBase, maxWidth: 560, width: '100%', margin: '0 auto' }}>
        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>
          {currentJudge ? `Judge: ${currentJudge.name}` : 'Judge station'}
        </p>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 32 }}>Areas of competition</h2>
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>Select an area to score. Finalized areas are locked.</p>
        {sortedAreas.map((area) => {
          const isFinished = finishedAreas.has(area.id)
          return (
            <div
              key={area.id}
              onClick={() => {
                setSelectedAreaId(area.id)
                setCurrentIndex(0)
                if (!isFinished) setShowCompletionView(false)
              }}
              style={{
                background: 'rgba(80,60,120,0.5)',
                borderRadius: 16,
                border: '1px solid rgba(201,162,39,0.5)',
                padding: 24,
                marginBottom: 16,
                cursor: 'pointer',
                color: '#fff',
              }}
            >
              <h3 style={{ margin: '0 0 8px 0', fontSize: 18, color: '#fff' }}>{area.name}</h3>
              {isFinished ? (
                <p style={{ color: 'rgba(180,255,180,0.95)', fontWeight: 600, margin: 0 }}>✓ Locked — Scores submitted to director</p>
              ) : (
                <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Click to score contestants</p>
              )}
            </div>
          )
        })}
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  if (selectedAreaId && selectedArea && isSelectedAreaFinalized) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={{ ...contentBase, maxWidth: 560, width: '100%', margin: '0 auto' }}>
        <button onClick={() => setSelectedAreaId(null)} style={{ ...btnSecondary, marginBottom: 24 }}>
          ← Back to areas
        </button>
        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 16 }}>{selectedArea.name}</h2>
        <div style={{ background: 'rgba(80,120,80,0.5)', borderRadius: 12, padding: 24, marginBottom: 24, textAlign: 'center', border: '1px solid rgba(201,162,39,0.5)' }}>
          <p style={{ color: 'rgba(180,255,180,0.95)', fontWeight: 600, margin: 0 }}>✓ Scoring locked — Submitted to director</p>
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: '8px 0 0 0', fontSize: 14 }}>You cannot change scores for this area.</p>
        </div>
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  if (showCompletionView) {
    const areasToShow = selectedAreaId && selectedArea ? [selectedArea] : sortedAreas
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={{ ...contentBase, maxWidth: 560, width: '100%', margin: '0 auto' }}>
        <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
          <button onClick={() => setShowCompletionView(false)} style={btnSecondary}>← Back to scoring</button>
          {selectedAreaId && (
            <button onClick={() => { setShowCompletionView(false); setSelectedAreaId(null); setReturnedToMissedScores(false); }} style={btnSecondary}>← Back to areas</button>
          )}
        </div>

        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 32 }}>
          {selectedAreaId ? selectedArea?.name : 'Scoring completion status'}
        </h2>

        {message && (
          <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 24 }}>{message}</p>
        )}

        {areasToShow.map((area) => {
          const status = getAreaCompletion(area.id)
          const isFinished = finishedAreas.has(area.id)
          return (
            <div
              key={area.id}
              style={{
                background: 'rgba(80,60,120,0.5)',
                borderRadius: 16,
                border: '1px solid rgba(201,162,39,0.5)',
                padding: 24,
                marginBottom: 24,
                color: '#fff',
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>{area.name}</h3>
              {isFinished ? (
                <p style={{ color: 'rgba(180,255,180,0.95)', fontWeight: 600 }}>✓ Submitted to director</p>
              ) : status.complete ? (
                <>
                  <p style={{ color: 'rgba(180,255,180,0.95)', marginBottom: 16 }}>All scores for {area.name} are complete.</p>
                  <button
                    type="button"
                    onClick={() => finishScoringForArea(area.id, () => setSelectedAreaId(null))}
                    disabled={saving}
                    style={btnStyle}
                  >
                    {saving ? 'Submitting…' : `Finish scoring for ${area.name}`}
                  </button>
                </>
              ) : (
                <>
                  <p style={{ color: 'rgba(255,220,150,0.95)', marginBottom: 12 }}>Some contestants still need scores:</p>
                  <ul style={{ margin: 0, paddingLeft: 20, color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>
                    {status.incompleteContestants.map((c) => (
                      <li key={c.id}>{c.number ? `#${c.number}` : 'No number'} — {c.name}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      const listForArea = area.id === selectedAreaId ? contestantsToScore : getContestantsForArea(area.id)
                      const first = status.incompleteContestants[0]
                      const idx = first ? listForArea.findIndex((c) => c.id === first.id) : 0
                      setSelectedAreaId(area.id)
                      setCurrentIndex(idx >= 0 ? idx : 0)
                      setReturnedToMissedScores(true)
                      setShowCompletionView(false)
                    }}
                    style={btnStyle}
                  >
                    Score first incomplete
                  </button>
                </>
              )}
            </div>
          )
        })}
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={{ ...contentBase, maxWidth: 560, width: '100%', margin: '0 auto' }}>
      <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
        {selectedAreaId && (
          <button onClick={() => setSelectedAreaId(null)} style={btnSecondary}>← Back to areas</button>
        )}
      </div>

      <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
      {selectedArea && (
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 8 }}>{selectedArea.name}</h2>
      )}
      <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.9)', marginBottom: 32 }}>Score each contestant. Range: {minScore}–{maxScore}</p>

      {message && (
        <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 24 }}>{message}</p>
      )}

      {(selectedAreaId ? contestantsToScore : contestants).length === 0 ? (
        <p style={{ color: '#fff', textAlign: 'center' }}>
          {selectedAreaId && contestants.length > 0 ? 'No contestants in your division compete in this area.' : 'No contestants yet.'}
        </p>
      ) : areas.length === 0 ? (
        <p style={{ color: '#fff', textAlign: 'center' }}>No areas of competition yet. The director will add them.</p>
      ) : (
        <>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8, color: '#fff' }}>Jump to contestant</label>
            <select
              value={currentIndex}
              onChange={(e) => setCurrentIndex(Number(e.target.value))}
              style={{ width: '100%', padding: 12, fontSize: 16, border: '1px solid #ccc', borderRadius: 8, background: '#fff', cursor: 'pointer' }}
            >
              {(selectedAreaId ? contestantsToScore : contestants).map((c, i) => {
                const completion = selectedAreaId
                  ? (() => {
                      const area = areas.find((a) => a.id === selectedAreaId)
                      if (!area) return { complete: false, completedCount: 0, totalCount: 0 }
                      const criteria = getCriteriaList(area)
                      let completedCount = 0
                      const key = `${c.id}_${selectedAreaId}`
                      const areaScores = scores[key] || {}
                      criteria.forEach((cr) => {
                        if (isCriterionComplete(areaScores[cr.name] ?? minScore)) completedCount++
                      })
                      return { complete: criteria.length > 0 && completedCount === criteria.length, completedCount, totalCount: criteria.length }
                    })()
                  : getContestantCompletion(c.id)
                const pct = completion.totalCount > 0 ? Math.round((completion.completedCount / completion.totalCount) * 100) : 0
                const status = completion.complete ? '✓ ' : completion.totalCount > 0 ? `(${pct}%) ` : ''
                return (
                  <option key={c.id} value={i}>
                    {status}#{c.number || i + 1} — {c.name}
                  </option>
                )
              })}
            </select>
          </div>

          {!selectedAreaId && (
            <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setShowCompletionView(true)} style={{ ...btnSecondary, flex: 1 }}>View completion status</button>
              {currentIndex === (selectedAreaId ? contestantsToScore : contestants).length - 1 && (
                <button type="button" onClick={() => setShowCompletionView(true)} style={{ ...btnStyle, flex: 1 }}>Finish & view summary</button>
              )}
            </div>
          )}

          <div style={{ background: 'rgba(80,60,120,0.5)', borderRadius: 16, border: '1px solid rgba(201,162,39,0.5)', padding: 40, marginBottom: 32, color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              {currentContestant?.photoUrl ? (
                <img src={currentContestant.photoUrl} alt="" style={{ width: 140, height: 140, borderRadius: '50%', objectFit: 'cover', border: '4px solid rgba(201,162,39,0.5)' }} />
              ) : (
                <div style={{ width: 140, height: 140, borderRadius: '50%', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>No photo</div>
              )}
            </div>
            <h2 style={{ textAlign: 'center', margin: '0 0 4px 0', fontSize: 24, color: '#fff' }}>{currentContestant?.name}</h2>
            <p style={{ textAlign: 'center', margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 18 }}>{currentContestant?.number ? `#${currentContestant.number}` : ''}</p>

            <div style={{ marginTop: 32 }}>
              {(selectedArea ? [selectedArea] : sortedAreas).map((area) => (
                <div key={area.id} style={{ marginBottom: 28 }}>
                  <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>{area.name}</h3>
                  {getCriteriaList(area).length === 0 ? (
                    <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>No criteria yet.</p>
                  ) : (
                    getCriteriaList(area).map((cr) => {
                      const key = `${currentContestant?.id}_${area.id}`
                      const current = scores[key] || {}
                      const val = current[cr.name] ?? minScore
                      return (
                        <div key={cr.name} style={{ marginBottom: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                            <label style={{ fontSize: 15, fontWeight: 500, color: '#fff' }}>{cr.name}{area.useCriterionWeights ? <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 'normal' }}> ({(cr.weight * 100).toFixed(0)}%)</span> : null}</label>
                            <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.9)' }}>{val}</span>
                          </div>
                          <input
                            type="range"
                            min={minScore}
                            max={maxScore}
                            step={step}
                            value={val}
                            onChange={(e) => updateScore(currentContestant.id, area.id, cr.name, parseFloat(e.target.value))}
                            style={{ width: '100%', height: 8, accentColor: '#1a1a2e' }}
                          />
                        </div>
                      )
                    })
                  )}
                  <div style={{ marginTop: 16 }}>
                    <label style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 6 }}>Comments</label>
                    <textarea
                      value={comments[`${currentContestant?.id}_${area.id}`] || ''}
                      onChange={(e) => updateComment(currentContestant.id, area.id, e.target.value)}
                      placeholder="Optional feedback for this contestant..."
                      rows={3}
                      style={{ width: '100%', padding: 10, fontSize: 14, border: '1px solid #ccc', borderRadius: 8, resize: 'vertical', fontFamily: 'inherit' }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => (selectedAreaId ? saveScoresForContestantAndArea(currentContestant.id, selectedAreaId) : null)}
              disabled={saving || (!selectedAreaId && areas.length > 0)}
              style={{ ...btnStyle, width: '100%', marginTop: 24 }}
            >
              {saving ? 'Saving…' : 'Save scores'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              style={{ ...btnSecondary, opacity: currentIndex === 0 ? 0.5 : 1 }}
            >
              ← Previous
            </button>
            <span style={{ fontSize: 15, color: '#fff' }}>
              {currentIndex + 1} of {(selectedAreaId ? contestantsToScore : contestants).length}
            </span>
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min((selectedAreaId ? contestantsToScore : contestants).length - 1, i + 1))}
              disabled={currentIndex === (selectedAreaId ? contestantsToScore : contestants).length - 1}
              style={{ ...btnSecondary, opacity: currentIndex === (selectedAreaId ? contestantsToScore : contestants).length - 1 ? 0.5 : 1 }}
            >
              Next →
            </button>
          </div>
        </>
      )}
      </div>
      <JudgeDimControl />
    </div>
  )
}
