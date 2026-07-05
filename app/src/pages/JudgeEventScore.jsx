import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  doc, getDoc, collection, getDocs, setDoc, updateDoc,
} from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import JudgeDimControl from '../components/JudgeDimControl'
import SkeletonLoader from '../components/SkeletonLoader'
import { useToast } from '../context/ToastContext'
import { getCriteriaList, computeAreaScoreTotal } from '../criteriaUtils'
import { persistOneJudgeContestantScores, persistAllJudgeContestantsForArea } from '../lib/judgeScoreFirestore'
import { cardGlass } from '../theme'

export default function JudgeEventScore() {
  const { eventId } = useParams()
  const navigate = useNavigate()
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
  const [scoreInputMode, setScoreInputMode] = useState(() => {
    try {
      return localStorage.getItem('judgeScoreInputMode') || 'slider'
    } catch { return 'slider' }
  })

  const judgeEmail = auth.currentUser?.email?.toLowerCase()
  const { showToast } = useToast()

  useEffect(() => {
    async function load() {
      if (!eventId || !judgeEmail) return
      try {
        const eventSnap = await getDoc(doc(db, 'events', eventId))
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        const eventData = { id: eventSnap.id, ...eventSnap.data() }
        const judgeEmails = eventData.judgeEmails || []
        if (!judgeEmails.includes(judgeEmail)) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent(eventData)

        const [contestantsSnap, areasSnap, scoresSnap, areaResultsSnap, judgesSnap, divisionsSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'scores')),
          getDocs(collection(db, 'events', eventId, 'areaResults')),
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'divisions')),
        ])
        const judgesList = judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        setJudges(judgesList)
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))

        // Link judge doc to Crown Hub user for messaging (when judge uses scoring)
        const myJudge = judgesList.find((j) => (j.email || '').toLowerCase() === judgeEmail)
        if (myJudge && !myJudge.userId && auth.currentUser?.uid) {
          updateDoc(doc(db, 'events', eventId, 'judges', myJudge.id), { userId: auth.currentUser.uid }).catch(() => {})
        }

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
          if (data.judgeEmail === judgeEmail) {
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
          if (data.judgeId === auth.currentUser?.uid) finished.add(data.areaId)
        })
        setFinishedAreas(finished)
      } catch (e) {
        setMessage(e.message || 'Could not load event.')
      }
      setLoading(false)
    }
    load()
  }, [eventId, judgeEmail])

  // Filter contestants by area (who competes in selected area) and judge's divisions
  const currentJudge = judges.find((j) => (j.email || '').toLowerCase() === judgeEmail)
  const judgeDivisionIds = currentJudge?.divisionIds
  const judgeAreaIds = currentJudge?.areaIds
  const areasForJudge = judgeAreaIds?.length
    ? areas.filter((a) => judgeAreaIds.includes(a.id))
    : areas
  const sortedAreas = [...areasForJudge].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const divisionOrderMap = Object.fromEntries(
    [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d, i) => [d.id, i])
  )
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

  /** Writes current contestant + selected-area draft to Cloud before leaving the row (matches station behavior). */
  const flushCurrentContestantScores = useCallback(async () => {
    const uid = auth.currentUser?.uid
    if (!selectedAreaId || !currentContestant || !eventId || !uid) return
    const areaObj = areas.find((a) => a.id === selectedAreaId)
    if (!areaObj) return
    await persistOneJudgeContestantScores(db, {
      eventId,
      judgeId: uid,
      judgeEmail,
      contestant: currentContestant,
      areaId: selectedAreaId,
      area: areaObj,
      scoresState: scores,
      commentsState: comments,
      minScore,
    })
  }, [selectedAreaId, currentContestant, eventId, areas, judgeEmail, scores, comments, minScore])

  useEffect(() => {
    if (loading || !event || showCompletionView) return
    const cc = contestantsToScore[currentIndex]
    if (!cc) return
    const selectedAreaObj = selectedAreaId ? areas.find((a) => a.id === selectedAreaId) : null
    const areasToShow = selectedAreaId && selectedAreaObj ? [selectedAreaObj] : sortedAreas
    const firstArea = areasToShow[0]
    if (!firstArea) return
    const criteria = getCriteriaList(firstArea)
    const cr = criteria[0]
    if (!cr) return
    const id = `score-${cc.id}-${firstArea.id}-${cr.name}`
    const raf = requestAnimationFrame(() => {
      const active = document.activeElement
      if (active?.tagName === 'TEXTAREA') return
      if (active?.tagName === 'INPUT' && active.id && !active.id.startsWith('score-')) return
      const el = document.getElementById(id)
      if (el && typeof el.focus === 'function') {
        try {
          el.focus({ preventScroll: true })
        } catch {
          el.focus()
        }
      }
    })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refocus only on contestant/area navigation; list refs change every render and steal comment focus
  }, [loading, event, showCompletionView, selectedAreaId, currentIndex, scoreInputMode, currentContestant?.id])

  const saveScoresRef = useRef(null)

  // Keyboard shortcuts: Enter = save, ArrowRight = next, ArrowLeft = previous (when in scoring view, not in input)
  useEffect(() => {
    if (showCompletionView) return
    const list = selectedAreaId ? contestantsToScore : contestants
    const maxIdx = list.length - 1
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return
      if (e.key === 'Enter' && selectedAreaId && currentContestant && !saving) {
        e.preventDefault()
        saveScoresRef.current?.(currentContestant.id, selectedAreaId)
      } else if (e.key === 'ArrowRight' && currentIndex < maxIdx) {
        e.preventDefault()
        void flushCurrentContestantScores().then(() => setCurrentIndex((i) => i + 1)).catch((err) => {
          setMessage(err?.message || 'Could not save before switching contestants.')
        })
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault()
        void flushCurrentContestantScores().then(() => setCurrentIndex((i) => i - 1)).catch((err) => {
          setMessage(err?.message || 'Could not save before switching contestants.')
        })
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCompletionView, selectedAreaId, contestantsToScore, contestants, currentIndex, currentContestant, saving, flushCurrentContestantScores])

  // A criterion score is "complete" (meaningfully entered) if > minScore
  function isCriterionComplete(val) {
    return val != null && parseFloat(val) > minScore
  }

  function getContestantCompletion(contestantId) {
    let completedCount = 0
    let totalCount = 0
    for (const area of areasForJudge) {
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
    const uid = auth.currentUser?.uid
    if (!uid) return
    setSaving(true)
    setMessage('')
    try {
      const contestantRow = contestantsToScore.find((c) => c.id === contestantId)
        || contestants.find((c) => c.id === contestantId)
        || { id: contestantId }
      await persistOneJudgeContestantScores(db, {
        eventId,
        judgeId: uid,
        judgeEmail,
        contestant: contestantRow,
        areaId,
        area,
        scoresState: scores,
        commentsState: comments,
        minScore,
      })
      showToast('Scores saved.')
      setMessage('')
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

  saveScoresRef.current = saveScoresForContestantAndArea

  async function finishScoringForArea(areaId, onSuccess) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return
    const uid = auth.currentUser?.uid
    if (!uid) return
    const status = getAreaCompletion(areaId)
    if (!status.complete) {
      setMessage(`Cannot finalize ${area.name}: some contestants still need scores.`)
      return
    }
    setSaving(true)
    setMessage('')
    try {
      const listForArea = areaId === selectedAreaId ? contestantsToScore : getContestantsForArea(areaId)

      await persistAllJudgeContestantsForArea(db, {
        eventId,
        judgeId: uid,
        judgeEmail,
        contestantsToPersist: listForArea,
        areaId,
        area,
        scoresState: scores,
        commentsState: comments,
        minScore,
      })

      const rankings = []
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

      const docId = `${areaId}_${auth.currentUser.uid}`
      await setDoc(doc(db, 'events', eventId, 'areaResults', docId), {
        areaId,
        areaName: area.name ?? '',
        judgeId: auth.currentUser.uid,
        judgeEmail: judgeEmail ?? '',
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

  const pageWrapper = { position: 'relative', minHeight: '100vh' }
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
  const contentBase = { position: 'relative', zIndex: 1, padding: 'clamp(12px, 4vw, 24px)', maxWidth: 560, width: '100%', margin: '0 auto', color: '#fff' }

  if (loading) return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={contentBase}>
        <div style={{ marginBottom: 16 }}><div className="ch-skeleton" style={{ height: 32, width: 200, borderRadius: 8 }} /></div>
        <SkeletonLoader variant="list" lines={4} />
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="ch-skeleton" style={{ height: 80, borderRadius: 16 }} />)}
        </div>
      </div>
      <JudgeDimControl />
    </div>
  )
  if (!event) return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={contentBase}>Event not found or you are not assigned as a judge.</div>
      <JudgeDimControl />
    </div>
  )

  const btnStyle = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 16 }
  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.9)', color: '#1a1a2e', border: '1px solid rgba(201,162,39,0.4)', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }

  const selectedArea = selectedAreaId ? areas.find((a) => a.id === selectedAreaId) : null
  const isSelectedAreaFinalized = selectedAreaId ? finishedAreas.has(selectedAreaId) : false
  const currentAreaIndex = selectedAreaId ? sortedAreas.findIndex((a) => a.id === selectedAreaId) : -1
  const contestantList = selectedAreaId ? contestantsToScore : contestants

  // Area list view - show when no area selected and we have areas + contestants
  if (!selectedAreaId && sortedAreas.length > 0 && contestants.length > 0) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <button onClick={() => navigate('/judge')} style={{ ...btnSecondary, marginBottom: 24 }}>
          ← Back to events
        </button>
        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 32 }}>Areas of competition</h2>
        <p style={{ textAlign: 'center', color: '#fff', marginBottom: 24 }}>Select an area to score. Finalized areas are locked.</p>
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
                ...cardGlass,
                borderRadius: 20,
                padding: 24,
                marginBottom: 16,
                cursor: 'pointer',
                border: '2px solid transparent',
              }}
            >
              <h3 style={{ margin: '0 0 8px 0', fontSize: 18 }}>{area.name}</h3>
              {isFinished ? (
                <p style={{ color: '#0a0', fontWeight: 600, margin: 0 }}>✓ Locked — Scores submitted to director</p>
              ) : (
                <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Click to score contestants</p>
              )}
            </div>
          )
        })}
        <button onClick={() => signOut(auth)} style={{ ...btnSecondary, marginTop: 24 }}>
          Sign out
        </button>
        </div>
      <JudgeDimControl />
      </div>
    )
  }

  // Locked view - area selected but finalized (read-only)
  if (selectedAreaId && selectedArea && isSelectedAreaFinalized) {
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <button
          onClick={() => setSelectedAreaId(null)}
          style={{ ...btnSecondary, marginBottom: 24 }}
        >
          ← Back to areas
        </button>
        <button onClick={() => navigate('/judge')} style={{ ...btnSecondary, marginBottom: 24, marginLeft: 8 }}>
          Back to events
        </button>
        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 16 }}>{selectedArea.name}</h2>
        <div style={{ background: '#e8f5e9', borderRadius: 12, padding: 24, marginBottom: 24, textAlign: 'center' }}>
          <p style={{ color: '#0a0', fontWeight: 600, margin: 0 }}>✓ Scoring locked — Submitted to director</p>
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: '8px 0 0 0', fontSize: 14 }}>You cannot change scores for this area.</p>
        </div>
        <button onClick={() => signOut(auth)} style={{ ...btnSecondary, marginTop: 24 }}>
          Sign out
        </button>
        </div>
      <JudgeDimControl />
      </div>
    )
  }

  // Completion summary view (after last contestant or when toggled)
  if (showCompletionView) {
    const areasToShow = selectedAreaId && selectedArea ? [selectedArea] : sortedAreas
    return (
      <div style={pageWrapper}>
        <div style={bgLayer} />
        <div style={contentBase}>
        <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
          <button onClick={() => setShowCompletionView(false)} style={{ ...btnSecondary }}>
            ← Back to scoring
          </button>
          {selectedAreaId && (
            <button onClick={() => { setShowCompletionView(false); setSelectedAreaId(null); setReturnedToMissedScores(false); }} style={{ ...btnSecondary }}>
              ← Back to areas
            </button>
          )}
          <button onClick={() => navigate('/judge')} style={{ ...btnSecondary }}>
            Back to events
          </button>
        </div>

        <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 32 }}>
          {selectedAreaId ? selectedArea?.name : 'Scoring completion status'}
        </h2>

        {message && (
          <p style={{ padding: 12, background: message.includes('Could not') ? '#ffe0e0' : '#e0ffe0', color: '#fff', borderRadius: 8, marginBottom: 24 }}>{message}</p>
        )}

        {areasToShow.map((area) => {
          const status = getAreaCompletion(area.id)
          const isFinished = finishedAreas.has(area.id)
          return (
            <div
              key={area.id}
              style={{
                ...cardGlass,
                borderRadius: 20,
                padding: 24,
                marginBottom: 24,
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: 18 }}>{area.name}</h3>
              {isFinished ? (
                <p style={{ color: '#0a0', fontWeight: 600 }}>✓ Submitted to director</p>
              ) : status.complete ? (
                <>
                  <p style={{ color: '#0a0', marginBottom: 16 }}>All scores for {area.name} are complete.</p>
                  <button
                    type="button"
                    onClick={() => finishScoringForArea(area.id, () => setSelectedAreaId(null))}
                    disabled={saving}
                    style={{ ...btnStyle }}
                  >
                    {saving ? 'Submitting…' : `Finish scoring for ${area.name}`}
                  </button>
                </>
              ) : (
                <>
                  <p style={{ color: '#c60', marginBottom: 12 }}>Some contestants still need scores:</p>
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
                    style={{ ...btnStyle }}
                  >
                    Score first incomplete
                  </button>
                </>
              )}
            </div>
          )
        })}

        <button onClick={() => signOut(auth)} style={{ ...btnSecondary, marginTop: 24 }}>
          Sign out
        </button>
        </div>
      <JudgeDimControl />
      </div>
    )
  }

  return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={contentBase}>
      <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
        {selectedAreaId && (
          <button onClick={() => setSelectedAreaId(null)} style={{ ...btnSecondary }}>
            ← Back to areas
          </button>
        )}
        <button onClick={() => navigate('/judge')} style={{ ...btnSecondary }}>
          Back to events
        </button>
      </div>

      <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff' }}>{event.name}</h1>
      {selectedArea && (
        <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 8 }}>{selectedArea.name}</h2>
      )}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {selectedAreaId && sortedAreas.length > 0 && currentAreaIndex >= 0 && (
          <span style={{ padding: '8px 16px', background: 'rgba(201,162,39,0.3)', borderRadius: 12, fontSize: 16, fontWeight: 600, color: '#fff' }}>
            Area {currentAreaIndex + 1} of {sortedAreas.length}
          </span>
        )}
        <span style={{ padding: '8px 16px', background: 'rgba(201,162,39,0.3)', borderRadius: 12, fontSize: 16, fontWeight: 600, color: '#fff' }}>
          Contestant {currentIndex + 1} of {contestantList.length}
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
        <p style={{ margin: 0, color: '#fff' }}>Score each contestant. Range: {minScore}–{maxScore}</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="radio"
              name="scoreInputMode"
              checked={scoreInputMode === 'slider'}
              onChange={() => { setScoreInputMode('slider'); try { localStorage.setItem('judgeScoreInputMode', 'slider') } catch {} }}
              style={{ accentColor: '#1a1a2e' }}
            />
            Slider
          </label>
          <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="radio"
              name="scoreInputMode"
              checked={scoreInputMode === 'number'}
              onChange={() => { setScoreInputMode('number'); try { localStorage.setItem('judgeScoreInputMode', 'number') } catch {} }}
              style={{ accentColor: '#1a1a2e' }}
            />
            Number
          </label>
        </div>
      </div>

      {message && (
        <p style={{ padding: 12, background: message.includes('Could not') ? '#ffe0e0' : '#e0ffe0', color: '#fff', borderRadius: 8, marginBottom: 24 }}>{message}</p>
      )}

      {contestantList.length === 0 ? (
        <p style={{ color: '#fff', textAlign: 'center' }}>
          {selectedAreaId && contestants.length > 0 ? 'No contestants in your division compete in this area.' : 'No contestants yet.'}
        </p>
      ) : sortedAreas.length === 0 ? (
        <p style={{ color: '#fff', textAlign: 'center' }}>
          {areas.length > 0 && judgeAreaIds?.length ? 'No areas assigned to you. Contact the director.' : 'No areas of competition yet. The director will add them.'}
        </p>
      ) : (
        <>
          {/* Contestant dropdown - jump to any contestant */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8, color: '#fff' }}>
              Jump to contestant
            </label>
            <select
              value={currentIndex}
              onChange={(e) => {
                const nextIdx = Number(e.target.value)
                void flushCurrentContestantScores().then(() => setCurrentIndex(nextIdx)).catch((err) => {
                  setMessage(err?.message || 'Could not save before switching contestants.')
                })
              }}
              style={{
                width: '100%',
                padding: 12,
                fontSize: 16,
                border: '1px solid #ccc',
                borderRadius: 8,
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              {contestantList.map((c, i) => {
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

          {/* Completion status / View summary button - hide when in area mode (area has its own flow) */}
          {!selectedAreaId && (
            <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowCompletionView(true)}
                style={{ ...btnSecondary, flex: 1 }}
              >
                View completion status
              </button>
              {currentIndex === contestantList.length - 1 && (
                <button
                  type="button"
                  onClick={() => setShowCompletionView(true)}
                  style={{ ...btnStyle, flex: 1 }}
                >
                  Finish & view summary
                </button>
              )}
            </div>
          )}

          {/* Contestant card */}
          <div style={{ ...cardGlass, borderRadius: 20, padding: 40, marginBottom: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              {currentContestant?.photoUrl ? (
                <img
                  src={currentContestant.photoUrl}
                  alt=""
                  style={{ width: 140, height: 140, borderRadius: '50%', objectFit: 'cover', border: '4px solid #e8e8e8' }}
                />
              ) : (
                <div style={{ width: 140, height: 140, borderRadius: '50%', background: '#ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  No photo
                </div>
              )}
            </div>
            <h2 style={{ textAlign: 'center', margin: '0 0 4px 0', fontSize: 24 }}>{currentContestant?.name}</h2>
            <p style={{ textAlign: 'center', margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 18 }}>
              {currentContestant?.number ? `#${currentContestant.number}` : ''}
            </p>

            <div style={{ marginTop: 32 }}>
              {(selectedArea ? [selectedArea] : sortedAreas).map((area) => (
                <div key={area.id} style={{ marginBottom: 28 }}>
                  <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: 'rgba(255,255,255,0.95)' }}>{area.name}</h3>
                  {getCriteriaList(area).length === 0 ? (
                    <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>No criteria yet.</p>
                  ) : (
                    getCriteriaList(area).map((cr) => {
                      const key = `${currentContestant?.id}_${area.id}`
                      const current = scores[key] || {}
                      const val = current[cr.name] ?? minScore
                      return (
                        <div key={cr.name} style={{ marginBottom: 16 }} className="ch-score-range">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <label htmlFor={`score-${currentContestant?.id}-${area.id}-${cr.name}`} style={{ fontSize: 15, fontWeight: 500 }}>{cr.name}{area.useCriterionWeights ? <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 'normal' }}> ({(cr.weight * 100).toFixed(0)}%)</span> : null}</label>
                            {scoreInputMode === 'slider' ? (
                              <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.9)' }}>{val}</span>
                            ) : (
                              <input
                                id={`score-${currentContestant?.id}-${area.id}-${cr.name}`}
                                type="number"
                                min={minScore}
                                max={maxScore}
                                step={step}
                                value={val}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value)
                                  if (!Number.isNaN(v)) updateScore(currentContestant.id, area.id, cr.name, Math.min(maxScore, Math.max(minScore, v)))
                                }}
                                style={{ width: 72, padding: '6px 8px', fontSize: 15, border: '1px solid #ccc', borderRadius: 8, textAlign: 'center' }}
                                aria-label={`Score for ${cr.name}`}
                              />
                            )}
                          </div>
                          {scoreInputMode === 'slider' && (
                            <input
                              id={`score-${currentContestant?.id}-${area.id}-${cr.name}`}
                              type="range"
                              min={minScore}
                              max={maxScore}
                              step={step}
                              value={val}
                              onChange={(e) => updateScore(currentContestant.id, area.id, cr.name, parseFloat(e.target.value))}
                              style={{ width: '100%', height: 8, accentColor: '#1a1a2e' }}
                              aria-label={`Score for ${cr.name}`}
                            />
                          )}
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
              onClick={() => (selectedAreaId
                ? saveScoresForContestantAndArea(currentContestant.id, selectedAreaId)
                : null)}
              disabled={saving || (!selectedAreaId && areas.length > 0)}
              style={{ ...btnStyle, width: '100%', marginTop: 24 }}
            >
              {saving ? 'Saving…' : 'Save scores'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <button
              type="button"
              onClick={() => {
                void flushCurrentContestantScores().then(() => setCurrentIndex((i) => Math.max(0, i - 1))).catch((err) => {
                  setMessage(err?.message || 'Could not save before switching contestants.')
                })
              }}
              disabled={currentIndex === 0}
              style={{ ...btnSecondary, opacity: currentIndex === 0 ? 0.5 : 1 }}
            >
              ← Previous
            </button>
            <span style={{ fontSize: 15, color: '#fff' }}>
              {currentIndex + 1} of {contestantList.length}
            </span>
            <button
              type="button"
              onClick={() => {
                void flushCurrentContestantScores().then(() => setCurrentIndex((i) => Math.min(contestantList.length - 1, i + 1))).catch((err) => {
                  setMessage(err?.message || 'Could not save before switching contestants.')
                })
              }}
              disabled={currentIndex === contestantList.length - 1}
              style={{ ...btnSecondary, opacity: currentIndex === contestantList.length - 1 ? 0.5 : 1 }}
            >
              Next →
            </button>
          </div>
        </>
      )}

      <button onClick={() => signOut(auth)} style={{ ...btnSecondary, marginTop: 24 }}>
        Sign out
      </button>
      </div>
      <JudgeDimControl />
    </div>
  )
}
