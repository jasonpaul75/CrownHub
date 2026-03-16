import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs, setDoc, deleteDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { computeAreaScoreTotal } from '../criteriaUtils'

export default function EventScores() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [areaResults, setAreaResults] = useState([])
  const [judges, setJudges] = useState([])
  const [divisions, setDivisions] = useState([])
  const [supremeDivisions, setSupremeDivisions] = useState([])
  const [loading, setLoading] = useState(true)

  const [deductions, setDeductions] = useState({}) // { contestantId_areaId: { deduction, comment } }
  const [recomputing, setRecomputing] = useState(false)
  const [recomputeMessage, setRecomputeMessage] = useState('')

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [eventSnap, contestantsSnap, areasSnap, resultsSnap, deductionsSnap, divisionsSnap, supremeSnap, judgesSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'areaResults')),
          getDocs(collection(db, 'events', eventId, 'deductions')),
          getDocs(collection(db, 'events', eventId, 'divisions')),
          getDocs(collection(db, 'events', eventId, 'supremeDivisions')),
          getDocs(collection(db, 'events', eventId, 'judges')),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreaResults(resultsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setSupremeDivisions(supremeSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setJudges(judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        const dedMap = {}
        deductionsSnap.docs.forEach((d) => {
          const data = d.data()
          dedMap[`${data.contestantId}_${data.areaId}`] = { deduction: data.deduction ?? 0, comment: data.comment || '' }
        })
        setDeductions(dedMap)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (auth.currentUser?.uid !== event.directorId) {
    return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>
  }
  if (!hasEventAccess) return <DirectorUpgradePrompt />

  const areaIds = new Set(areas.map((a) => a.id))
  const judgeIds = [...new Set(areaResults.map((r) => r.judgeId))]
  const judgesWithAllAreas = judgeIds.filter((jid) => {
    const submittedAreas = new Set(areaResults.filter((r) => r.judgeId === jid).map((r) => r.areaId))
    return areaIds.size > 0 && [...areaIds].every((aid) => submittedAreas.has(aid))
  })

  // Mandatory vs optional areas
  const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
  const optionalAreas = areas.filter((a) => a.mandatory === false)

  const judgeById = Object.fromEntries(judges.map((j) => [j.id, j]))
  const getJudgeWeight = (jid) => {
    const j = judgeById[jid]
    const w = parseFloat(j?.weight)
    return Number.isFinite(w) && w > 0 ? w : 1
  }

  // Overall: weighted combination of MANDATORY areas and judges, with deductions
  const totalWeight = mandatoryAreas.reduce((s, a) => s + (parseFloat(a.weight) || 1 / Math.max(mandatoryAreas.length, 1)), 0) || 1
  const contestantTotals = {}
  for (const c of contestants) contestantTotals[c.id] = { name: c.name, number: c.number, weightedSum: 0 }
  for (const jid of judgesWithAllAreas) {
    const jw = getJudgeWeight(jid)
    for (const area of mandatoryAreas) {
      const res = areaResults.find((r) => r.judgeId === jid && r.areaId === area.id)
      const aw = (parseFloat(area.weight) || 1 / Math.max(mandatoryAreas.length, 1)) / totalWeight
      if (res?.rankings) {
        for (const r of res.rankings) {
          if (contestantTotals[r.contestantId]) {
            const ded = deductions[`${r.contestantId}_${area.id}`]?.deduction ?? 0
            contestantTotals[r.contestantId].weightedSum += jw * aw * Math.max(0, r.totalScore - ded)
          }
        }
      }
    }
  }

  const overallList = Object.entries(contestantTotals)
    .filter(([, v]) => v.weightedSum > 0)
    .map(([cid, v]) => ({ contestantId: cid, ...v, total: v.weightedSum }))
    .sort((a, b) => b.total - a.total)

  // Per-area results: for each area, weighted aggregate across judges, subtract deductions, rank
  const areaLists = areas.map((area) => {
    const resultsForArea = areaResults.filter((r) => r.areaId === area.id)
    if (resultsForArea.length === 0) return { area, list: [] }
    const byContestant = {}
    for (const res of resultsForArea) {
      const jw = getJudgeWeight(res.judgeId)
      for (const r of res.rankings || []) {
        if (!byContestant[r.contestantId]) byContestant[r.contestantId] = { name: r.contestantName, number: r.contestantNumber, weightedSum: 0 }
        byContestant[r.contestantId].weightedSum += jw * r.totalScore
      }
    }
    const dedKey = (cid) => `${cid}_${area.id}`
    const list = Object.entries(byContestant)
      .filter(([, v]) => v.weightedSum > 0)
      .map(([cid, v]) => {
        const ded = deductions[dedKey(cid)]?.deduction ?? 0
        return { contestantId: cid, ...v, total: Math.max(0, v.weightedSum - ded) }
      })
      .sort((a, b) => b.total - a.total)
    return { area, list }
  })

  const mandatoryAreaLists = areaLists.filter(({ area }) => area.mandatory !== false)
  const optionalAreaLists = areaLists.filter(({ area }) => area.mandatory === false)

  // Division groups: when divisions exist, show results per division; otherwise show all together
  const contestantIdsByDivision = {}
  if (divisions.length > 0) {
    for (const d of divisions) {
      contestantIdsByDivision[d.id] = new Set(contestants.filter((c) => c.divisionId === d.id).map((c) => c.id))
    }
    const unassigned = contestants.filter((c) => !c.divisionId).map((c) => c.id)
    if (unassigned.length > 0) contestantIdsByDivision._unassigned = new Set(unassigned)
  }
  const sortedDivisions = [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const divisionGroups =
    divisions.length > 0
      ? [
          ...sortedDivisions.map((d) => ({ id: d.id, name: d.name })),
          ...(contestantIdsByDivision._unassigned ? [{ id: '_unassigned', name: 'Unassigned' }] : []),
        ]
      : [{ id: '_all', name: null }]

  // Supreme divisions: contestants with supreme=true whose divisionId is in the supreme's divisionIds
  const supremeDivisionResults = [...(supremeDivisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((sd) => {
    const divisionIdSet = new Set(sd.divisionIds || [])
    const eligibleIds = new Set(
      contestants
        .filter((c) => c.supreme && c.divisionId && divisionIdSet.has(c.divisionId))
        .map((c) => c.id)
    )
    if (eligibleIds.size === 0) return { supremeDivision: sd, list: [] }
    const byCont = {}
    for (const cid of eligibleIds) {
      const c = contestants.find((x) => x.id === cid)
      if (c) byCont[cid] = { name: c.name, number: c.number, weightedSum: 0 }
    }
    for (const jid of judgesWithAllAreas) {
      const jw = getJudgeWeight(jid)
      for (const area of mandatoryAreas) {
        const res = areaResults.find((r) => r.judgeId === jid && r.areaId === area.id)
        const aw = (parseFloat(area.weight) || 1 / Math.max(mandatoryAreas.length, 1)) / totalWeight
        if (res?.rankings) {
          for (const r of res.rankings) {
            if (!eligibleIds.has(r.contestantId)) continue
            if (byCont[r.contestantId]) {
              const ded = deductions[`${r.contestantId}_${area.id}`]?.deduction ?? 0
              byCont[r.contestantId].weightedSum += jw * aw * Math.max(0, r.totalScore - ded)
            }
          }
        }
      }
    }
    const list = Object.entries(byCont)
      .filter(([, v]) => v.weightedSum > 0)
      .map(([cid, v]) => ({ contestantId: cid, ...v, total: v.weightedSum }))
      .sort((a, b) => b.total - a.total)
    return { supremeDivision: sd, list }
  })

  const hasAnyResults = overallList.length > 0 || areaLists.some((a) => a.list.length > 0) || supremeDivisionResults.some((s) => s.list.length > 0)

  async function recomputeAreaResults() {
    setRecomputing(true)
    setRecomputeMessage('')
    try {
      const [scoresSnap, judgesSnap] = await Promise.all([
        getDocs(collection(db, 'events', eventId, 'scores')),
        getDocs(collection(db, 'events', eventId, 'judges')),
      ])
      const scores = scoresSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const judges = judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const judgeById = Object.fromEntries(judges.map((j) => [j.id, j]))
      const contestantById = Object.fromEntries(contestants.map((c) => [c.id, c]))
      const areaById = Object.fromEntries(areas.map((a) => [a.id, a]))
      const minScore = parseFloat(event?.scoringMin) || 0.1

      const byJudgeArea = {}
      for (const s of scores) {
        const jid = s.judgeId
        const aid = s.areaId
        if (!jid || !aid) continue
        const key = `${jid}_${aid}`
        if (!byJudgeArea[key]) byJudgeArea[key] = { judgeId: jid, areaId: aid, scoreDocs: [] }
        byJudgeArea[key].scoreDocs.push(s)
      }

      const toWrite = []
      for (const k of Object.keys(byJudgeArea)) {
        const { judgeId, areaId, scoreDocs } = byJudgeArea[k]
        const area = areaById[areaId]
        if (!area) continue
        const first = scoreDocs[0]
        const judge = judgeById[judgeId]
        const judgeName = (judge?.name ?? first?.judgeName ?? (first?.judgeEmail || '').split('@')[0]) || 'Judge'
        const judgeEmail = (judge?.email || first?.judgeEmail || '').toLowerCase() || ''

        const rankings = []
        for (const scoreDoc of scoreDocs) {
          const c = contestantById[scoreDoc.contestantId]
          const total = computeAreaScoreTotal(scoreDoc.scores || {}, area, minScore)
          rankings.push({
            contestantId: scoreDoc.contestantId,
            contestantName: c?.name ?? '',
            contestantNumber: c?.number ?? '',
            totalScore: Math.round(total * 100) / 100,
          })
        }
        rankings.sort((a, b) => b.totalScore - a.totalScore)
        rankings.forEach((r, i) => { r.rank = i + 1 })

        toWrite.push({
          docId: `${areaId}_${judgeId}`,
          data: {
            areaId,
            areaName: area.name ?? '',
            judgeId,
            judgeEmail,
            judgeName,
            rankings,
            finalizedAt: new Date().toISOString(),
          },
        })
      }

      const resultsSnap = await getDocs(collection(db, 'events', eventId, 'areaResults'))
      await Promise.all(resultsSnap.docs.map((d) => deleteDoc(doc(db, 'events', eventId, 'areaResults', d.id))))

      await Promise.all(toWrite.map(({ docId, data }) => setDoc(doc(db, 'events', eventId, 'areaResults', docId), data)))

      const newSnap = await getDocs(collection(db, 'events', eventId, 'areaResults'))
      setAreaResults(newSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setRecomputeMessage(`Recomputed ${toWrite.length} area result(s) from raw scores.`)
    } catch (err) {
      setRecomputeMessage(err.message || 'Could not recompute.')
    }
    setRecomputing(false)
  }

  const btnSecondary = { padding: '8px 16px', background: 'var(--ch-gold-light)', color: 'var(--ch-purple-dark)', border: '2px solid var(--ch-gold-dark)', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 560, width: '100%', margin: '0 auto', textAlign: 'center' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-results { background: #fff !important; color: #333 !important; }
          .print-results h1, .print-results h2, .print-results h3, .print-results h4 { color: #1a1a2e !important; }
          .print-results p { color: #555 !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 24 }}>
        <button onClick={() => navigate('/director')} style={{ ...btnSecondary, marginRight: 8 }}>
          ← Back to dashboard
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ ...btnSecondary, marginRight: 8 }}>
          Event details
        </button>
        {hasAnyResults && (
          <button onClick={() => window.print()} style={{ padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
            Print / Save as PDF
          </button>
        )}
      </div>

      <div className="print-results" style={{ color: '#fff' }}>
      <h1 style={{ marginTop: 0 }}>{event.name}</h1>
      <h2 style={{ fontSize: 20, marginBottom: 24, color: '#fff' }}>Score results</h2>
      {event.date && <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>{event.date}{event.location ? ` · ${event.location}` : ''}</p>}

      {(hasAnyResults || contestants.length > 0) && (
        <>
          <div className="no-print" style={{ marginBottom: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
              <button
                onClick={() => navigate(`/director/event/${eventId}/scores/matrix`)}
                style={{ ...btnSecondary, padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)', fontSize: 'clamp(14px, 2.5vw, 16px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Judges matrix
              </button>
              <button
                onClick={() => navigate(`/director/event/${eventId}/scores/raw`)}
                style={{ ...btnSecondary, padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)', fontSize: 'clamp(14px, 2.5vw, 16px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Raw data
              </button>
              <button
                onClick={() => navigate(`/director/event/${eventId}/scores/contestant-sheets`)}
                style={{ ...btnSecondary, padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)', fontSize: 'clamp(14px, 2.5vw, 16px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Print contestant score sheets
              </button>
              <button
                onClick={recomputeAreaResults}
                disabled={recomputing}
                style={{ ...btnSecondary, padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)', fontSize: 'clamp(14px, 2.5vw, 16px)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: recomputing ? 0.7 : 1 }}
                title="Rebuild area results from raw scores using the sum-of-criteria formula"
              >
                {recomputing ? 'Recomputing…' : 'Recompute area results'}
              </button>
            </div>
            <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', display: 'block', marginBottom: 8 }}>
              Judges matrix: each contestant&apos;s total score by judge and area. Raw data: every score by judge, area, and contestant. Recompute: rebuild results from raw scores.
            </span>
          </div>
          {recomputeMessage && (
            <div className="no-print" style={{ marginBottom: 16, padding: 12, background: recomputeMessage.includes('Could not') ? 'rgba(200,80,80,0.3)' : 'rgba(80,180,80,0.3)', borderRadius: 8, color: '#fff', fontSize: 14 }}>
              {recomputeMessage}
            </div>
          )}
          <div className="no-print" style={{ marginBottom: 24, padding: 16, background: 'rgba(0,0,0,0.3)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)' }}>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>View division results</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {divisionGroups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => navigate(`/director/event/${eventId}/scores/division/${group.id}`)}
                  style={{ ...btnSecondary, padding: '10px 16px' }}
                >
                  {group.name || 'All results'}
                </button>
              ))}
              {supremeDivisionResults.some((s) => s.list.length > 0) && (
                <button
                  onClick={() => navigate(`/director/event/${eventId}/scores/division/supreme`)}
                  style={{ ...btnSecondary, padding: '10px 16px' }}
                >
                  Supreme Divisions
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {!hasAnyResults && (
        <p style={{ color: '#fff' }}>
          No results yet. Judges must complete scoring and click &quot;Finish scoring&quot; for each area.
        </p>
      )}

      </div>

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
    </div>
  )
}
