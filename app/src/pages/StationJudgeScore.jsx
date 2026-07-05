import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import {
  doc, getDoc, collection, getDocs, setDoc,
} from 'firebase/firestore'
import { signInAnonymously } from 'firebase/auth'
import { auth, db, functions, httpsCallable } from '../firebase'
import JudgeDimControl from '../components/JudgeDimControl'
import SkeletonLoader from '../components/SkeletonLoader'
import { useToast } from '../context/ToastContext'
import { getCriteriaList, computeAreaScoreTotal } from '../criteriaUtils'
import { persistOneJudgeContestantScores, persistAllJudgeContestantsForArea } from '../lib/judgeScoreFirestore'

export default function StationJudgeScore() {
  const { eventId, judgeId } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('t')
  const navigate = useNavigate()

  /** Firestore/session identity comes from station token via registerStation — not from the URL alone (fixes broken/edited/truncated links). */
  const [canonicalIds, setCanonicalIds] = useState(null)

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
  /** Shown under "Event not found" when Firestore/read failed with an error vs missing doc. */
  const [eventLoadError, setEventLoadError] = useState('')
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

  const { showToast } = useToast()
  const resolvedEventId = canonicalIds?.eventId ?? eventId
  const resolvedJudgeId = canonicalIds?.judgeId ?? judgeId
  const currentJudge = judges.find((j) => j.id === resolvedJudgeId)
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
      await auth.authStateReady()
      const registerStation = httpsCallable(functions, 'registerStation')
      const { data } = await registerStation({ token })
      const ce = data?.eventId
      const cj = data?.judgeId
      if (!ce || !cj) {
        throw new Error('Station registration returned invalid data. Ask the director for a new link.')
      }
      setCanonicalIds({ eventId: ce, judgeId: cj })
      if (ce !== eventId || cj !== judgeId) {
        navigate(`/station/event/${ce}/judge/${cj}?t=${encodeURIComponent(token)}`, { replace: true })
      }
      setRegistered(true)
    } catch (err) {
      setRegisterError(err.message || err.code || 'Could not activate station.')
    }
  }, [token, eventId, judgeId, navigate])

  useEffect(() => {
    if (!token || !eventId || !judgeId) {
      setLoading(false)
      return
    }
    register()
  }, [token, eventId, judgeId, register])

  useEffect(() => {
    if (!registered || !canonicalIds) return
    const evId = canonicalIds.eventId
    const jdId = canonicalIds.judgeId

    async function runStep(label, fn) {
      try {
        return await fn()
      } catch (e) {
        const code = e?.code ? String(e.code) : ''
        const msg = e?.message ? String(e.message) : String(e)
        throw new Error(`${label}: ${code ? `${code}: ` : ''}${msg}`)
      }
    }

    async function load() {
      try {
        setEventLoadError('')
        await auth.authStateReady()
        if (!auth.currentUser) {
          throw new Error('Not signed in. Close this tab and open the station link again.')
        }
        await auth.currentUser.getIdToken()

        const eventSnap = await runStep('Reading event', () => getDoc(doc(db, 'events', evId)))
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })

        const contestantsSnap = await runStep('Reading contestants', () => getDocs(collection(db, 'events', evId, 'contestants')))
        const areasSnap = await runStep('Reading areas', () => getDocs(collection(db, 'events', evId, 'areas')))
        const scoresSnap = await runStep('Reading scores', () => getDocs(collection(db, 'events', evId, 'scores')))
        const areaResultsSnap = await runStep('Reading area results', () => getDocs(collection(db, 'events', evId, 'areaResults')))
        const judgesSnap = await runStep('Reading judges', () => getDocs(collection(db, 'events', evId, 'judges')))
        const divisionsSnap = await runStep('Reading divisions', () => getDocs(collection(db, 'events', evId, 'divisions')))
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
          if (data.judgeId === jdId) {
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
          if (data.judgeId === jdId) finished.add(data.areaId)
        })
        setFinishedAreas(finished)
      } catch (e) {
        setEvent(null)
        const code = e?.code ?? ''
        const msg = e?.message || 'Could not load event.'
        setEventLoadError(code ? `${code}: ${msg}` : msg)
      }
      setLoading(false)
    }
    load()
  }, [registered, canonicalIds])

  const judgeAreaIds = currentJudge?.areaIds
  const areasForJudge = judgeAreaIds?.length
    ? areas.filter((a) => judgeAreaIds.includes(a.id))
    : areas
  const sortedAreas = [...areasForJudge].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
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

  /** Writes current contestant + selected area criterion draft to Firestore (no navigation). Used when leaving a contestant without pressing Save. */
  const flushCurrentContestantScores = useCallback(async () => {
    if (!selectedAreaId || !currentContestant) return
    const areaObj = areas.find((a) => a.id === selectedAreaId)
    if (!areaObj) return
    await persistOneJudgeContestantScores(db, {
      eventId: resolvedEventId,
      judgeId: resolvedJudgeId,
      judgeEmail,
      contestant: currentContestant,
      areaId: selectedAreaId,
      area: areaObj,
      scoresState: scores,
      commentsState: comments,
      minScore,
    })
  }, [selectedAreaId, currentContestant, areas, resolvedEventId, resolvedJudgeId, judgeEmail, scores, comments, minScore])

  useEffect(() => {
    if (loading || !registered || !event || showCompletionView) return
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
  }, [loading, registered, event, showCompletionView, selectedAreaId, currentIndex, scoreInputMode, currentContestant?.id])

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
    setSaving(true)
    setMessage('')
    try {
      const contestantRow = contestantsToScore.find((c) => c.id === contestantId)
        || contestants.find((c) => c.id === contestantId)
      if (!contestantRow) {
        setMessage('This contestant is no longer in the event. Refresh the page and continue with the current roster.')
        setSaving(false)
        return
      }
      await persistOneJudgeContestantScores(db, {
        eventId: resolvedEventId,
        judgeId: resolvedJudgeId,
        judgeEmail,
        contestant: contestantRow,
        areaId,
        area,
        scoresState: scores,
        commentsState: comments,
        minScore,
      })
      showToast('Scores saved.')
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

  const saveScoresRef = useRef(saveScoresForContestantAndArea)
  saveScoresRef.current = saveScoresForContestantAndArea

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
        saveScoresRef.current(currentContestant.id, selectedAreaId)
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
      const listForArea = areaId === selectedAreaId ? contestantsToScore : getContestantsForArea(areaId)

      await persistAllJudgeContestantsForArea(db, {
        eventId: resolvedEventId,
        judgeId: resolvedJudgeId,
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

      const docId = `${areaId}_${resolvedJudgeId}`
      await setDoc(doc(db, 'events', resolvedEventId, 'areaResults', docId), {
        areaId,
        areaName: area.name ?? '',
        judgeId: resolvedJudgeId,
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
  const bannerIsErrorStyle = (m) =>
    /could not|permission|insufficient|denied|\berror\b/i.test(m || '')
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
        <div style={{ padding: 24, maxWidth: 560, margin: '0 auto' }}>
          <SkeletonLoader variant="list" lines={3} />
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3, 4].map((i) => <div key={i} className="ch-skeleton" style={{ height: 64, borderRadius: 12 }} />)}
          </div>
        </div>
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
          <h1 style={{ margin: '0 0 16px 0', color: '#fff' }}>{eventLoadError ? 'Could not load this event' : 'Event not found'}</h1>
          {!eventLoadError && (
            <p style={{ color: 'rgba(255,255,255,0.88)', margin: 0, lineHeight: 1.45 }}>
              The event ID in your link doesn’t match anything in Firebase. Copy the station link directly from director email / SMS —
              handwritten IDs can confuse <strong>I</strong>, <strong>l</strong>, and <strong>1</strong>.
            </p>
          )}
          {eventLoadError && (
            <p style={{ color: 'rgba(255,200,200,0.95)', margin: '16px 0 0', lineHeight: 1.45, fontSize: 14 }}>
              {eventLoadError}
            </p>
          )}
        </div>
        </div>
        <JudgeDimControl />
      </div>
    )
  }

  const selectedArea = selectedAreaId ? areas.find((a) => a.id === selectedAreaId) : null
  const isSelectedAreaFinalized = selectedAreaId ? finishedAreas.has(selectedAreaId) : false
  const currentAreaIndex = selectedAreaId ? sortedAreas.findIndex((a) => a.id === selectedAreaId) : -1
  const contestantList = selectedAreaId ? contestantsToScore : contestants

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
          <p style={{ padding: 12, background: bannerIsErrorStyle(message) ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 24 }}>{message}</p>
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
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>Score each contestant. Range: {minScore}–{maxScore}</p>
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
        <p style={{ padding: 12, background: bannerIsErrorStyle(message) ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 24 }}>{message}</p>
      )}

      {contestantList.length === 0 ? (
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
              onChange={(e) => {
                const nextIdx = Number(e.target.value)
                void flushCurrentContestantScores().then(() => setCurrentIndex(nextIdx)).catch((err) => {
                  setMessage(err?.message || 'Could not save before switching contestants.')
                })
              }}
              style={{ width: '100%', padding: 12, fontSize: 16, border: '1px solid #ccc', borderRadius: 8, background: '#fff', cursor: 'pointer' }}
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

          {!selectedAreaId && (
            <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setShowCompletionView(true)} style={{ ...btnSecondary, flex: 1 }}>View completion status</button>
              {currentIndex === contestantList.length - 1 && (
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
                        <div key={cr.name} style={{ marginBottom: 16 }} className="ch-score-range">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <label htmlFor={`score-${currentContestant?.id}-${area.id}-${cr.name}`} style={{ fontSize: 15, fontWeight: 500, color: '#fff' }}>{cr.name}{area.useCriterionWeights ? <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 'normal' }}> ({(cr.weight * 100).toFixed(0)}%)</span> : null}</label>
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
      </div>
      <JudgeDimControl />
    </div>
  )
}
