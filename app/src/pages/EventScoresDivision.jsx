import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { computeAreaAggregate } from '../scoringUtils'

const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }
const listItemStyle = {
  padding: '14px 20px',
  marginBottom: 8,
  marginLeft: 'auto',
  marginRight: 'auto',
  maxWidth: 500,
  background: 'rgba(0,0,0,0.25)',
  color: '#fff',
  borderRadius: 8,
  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

export default function EventScoresDivision() {
  const { eventId, divisionId } = useParams()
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
  const [deductions, setDeductions] = useState({})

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

  const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
  const totalWeight = mandatoryAreas.reduce((s, a) => s + (parseFloat(a.weight) || 1 / Math.max(mandatoryAreas.length, 1)), 0) || 1
  const judgeById = Object.fromEntries(judges.map((j) => [j.id, j]))

  const getJudgeWeight = (jid) => {
    const j = judgeById[jid]
    const w = parseFloat(j?.weight)
    return Number.isFinite(w) && w > 0 ? w : 1
  }

  const normMode = event?.scoringNormalization || 'none'

  const areaLists = areas.map((area) => {
    const resultsForArea = areaResults.filter((r) => r.areaId === area.id)
    if (resultsForArea.length === 0) return { area, list: [] }
    const byContestant = computeAreaAggregate(resultsForArea, getJudgeWeight, normMode)
    const dedKey = (cid) => `${cid}_${area.id}`
    const list = Object.entries(byContestant)
      .filter(([, v]) => (v.weightedSum ?? 0) > 0)
      .map(([cid, v]) => {
        const ded = deductions[dedKey(cid)]?.deduction ?? 0
        return { contestantId: cid, ...v, total: Math.max(0, (v.weightedSum ?? 0) - ded) }
      })
      .sort((a, b) => b.total - a.total)
    return { area, list }
  })
  const mandatoryAreaLists = areaLists.filter(({ area }) => area.mandatory !== false)
  const optionalAreaLists = areaLists.filter(({ area }) => area.mandatory === false)

  const contestantTotals = {}
  for (const c of contestants) contestantTotals[c.id] = { name: c.name, number: c.number, weightedSum: 0 }
  for (const { area, list } of mandatoryAreaLists) {
    const aw = (parseFloat(area.weight) || 1 / Math.max(mandatoryAreas.length, 1)) / totalWeight
    for (const item of list) {
      if (contestantTotals[item.contestantId]) contestantTotals[item.contestantId].weightedSum += aw * item.total
    }
  }
  const overallList = Object.entries(contestantTotals)
    .filter(([, v]) => v.weightedSum > 0)
    .map(([cid, v]) => ({ contestantId: cid, ...v, total: v.weightedSum }))
    .sort((a, b) => b.total - a.total)

  const contestantIdsByDivision = {}
  if (divisions.length > 0) {
    for (const d of divisions) {
      contestantIdsByDivision[d.id] = new Set(contestants.filter((c) => c.divisionId === d.id).map((c) => c.id))
    }
    const unassigned = contestants.filter((c) => !c.divisionId).map((c) => c.id)
    if (unassigned.length > 0) contestantIdsByDivision._unassigned = new Set(unassigned)
  }

  const supremeDivisionResults = [...(supremeDivisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((sd) => {
    const divisionIdSet = new Set(sd.divisionIds || [])
    const eligibleIds = new Set(
      contestants
        .filter((c) => c.supreme && c.divisionId && divisionIdSet.has(c.divisionId))
        .map((c) => c.id)
    )
    if (eligibleIds.size === 0) return { supremeDivision: sd, list: [], optionalLists: [] }
    const byCont = {}
    for (const cid of eligibleIds) {
      const c = contestants.find((x) => x.id === cid)
      if (c) byCont[cid] = { name: c.name, number: c.number, weightedSum: 0 }
    }
    for (const { area, list } of mandatoryAreaLists) {
      const aw = (parseFloat(area.weight) || 1 / Math.max(mandatoryAreas.length, 1)) / totalWeight
      for (const item of list) {
        if (eligibleIds.has(item.contestantId) && byCont[item.contestantId]) {
          byCont[item.contestantId].weightedSum += aw * item.total
        }
      }
    }
    const list = Object.entries(byCont)
      .filter(([, v]) => v.weightedSum > 0)
      .map(([cid, v]) => ({ contestantId: cid, ...v, total: v.weightedSum }))
      .sort((a, b) => b.total - a.total)
    // Optional competitions for this supreme: only contestants who are supreme-eligible AND have that optional area in their areaIds
    const optionalLists = optionalAreaLists.map(({ area, list: areaList }) => {
      const filtered = areaList.filter((r) => {
        if (!eligibleIds.has(r.contestantId)) return false
        const c = contestants.find((x) => x.id === r.contestantId)
        const contestantAreaIds = c?.areaIds || []
        return contestantAreaIds.includes(area.id)
      })
      return { area, list: filtered }
    }).filter(({ list: l }) => l.length > 0)
    return { supremeDivision: sd, list, optionalLists }
  })

  function filterByDivision(list, divId) {
    if (divId === '_all') return list
    const ids = contestantIdsByDivision[divId]
    if (!ids) return []
    return list.filter((r) => ids.has(r.contestantId))
  }

  function renderList(items) {
    return (
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {items.map((r, i) => (
          <li key={r.contestantId} style={listItemStyle}>
            <span>
              <strong>#{i + 1}</strong> {r.name}
              {r.number ? ` (#${r.number})` : ''}
            </span>
            <span style={{ fontWeight: 600, color: '#fff' }}>{r.total.toFixed(2)}</span>
          </li>
        ))}
      </ul>
    )
  }

  const divisionName =
    divisionId === 'supreme'
      ? 'Supreme Divisions'
      : divisionId === '_all'
        ? 'All results'
        : divisionId === '_unassigned'
          ? 'Unassigned'
          : divisions.find((d) => d.id === divisionId)?.name || divisionId

  const isSupreme = divisionId === 'supreme'
  const isValidDivision =
    isSupreme ||
    divisionId === '_all' ||
    divisionId === '_unassigned' ||
    divisions.some((d) => d.id === divisionId)

  if (!isValidDivision) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={btnSecondary}>
          ← Back to results
        </button>
        <p style={{ marginTop: 24 }}>Division not found.</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 560, width: '100%', margin: '0 auto', textAlign: 'center' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-results { background: #fff !important; color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-results h1, .print-results h2, .print-results h3, .print-results h4, .print-results h5 { color: #1a1a2e !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-results p, .print-results li, .print-results td, .print-results th, .print-results span { color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-results table { font-family: Arial, Helvetica, sans-serif !important; }
          body { background: #fff !important; font-family: Arial, Helvetica, sans-serif !important; }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 24, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={btnSecondary}>
          ← Back to results
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}/scores/matrix`)} style={btnSecondary}>
          Judges matrix
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}/scores/raw`)} style={btnSecondary}>
          Raw data
        </button>
        <button onClick={() => window.print()} style={{ padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          Print / Save as PDF
        </button>
      </div>

      <div className="print-results" style={{ color: '#fff' }}>
        <h1 style={{ marginTop: 0 }}>{event.name}</h1>
        <h2 style={{ fontSize: 22, marginBottom: 24, borderBottom: '2px solid rgba(255,255,255,0.4)', paddingBottom: 8, color: '#fff' }}>
          {divisionName}
        </h2>
        {event.date && <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>{event.date}{event.location ? ` · ${event.location}` : ''}</p>}

        {isSupreme ? (
          <>
            <p style={{ fontSize: 14, color: '#fff', margin: '0 0 24px 0' }}>
              Combined rankings for contestants opted into supreme divisions (from multiple age groups).
            </p>
            {supremeDivisionResults.map(({ supremeDivision, list, optionalLists }) =>
              list.length > 0 || optionalLists.length > 0 ? (
                <div key={supremeDivision.id} style={{ marginBottom: 32 }}>
                  <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>{supremeDivision.name}</h3>
                  {list.length > 0 && (
                    <>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>Overall (mandatory areas)</h4>
                      {renderList(list)}
                    </>
                  )}
                  {optionalLists.length > 0 && (
                    <div style={{ marginTop: 24 }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>Optional competition</h4>
                      <p style={{ fontSize: 14, color: '#fff', margin: '0 0 12px 0' }}>Only contestants checked as optionals and supreme appear below.</p>
                      {optionalLists.map(({ area, list: optList }) => (
                        <div key={area.id} style={{ marginBottom: 20 }}>
                          <h5 style={{ margin: '0 0 8px 0', fontSize: 15, color: '#fff' }}>{area.name}</h5>
                          {renderList(optList)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null
            )}
            {!supremeDivisionResults.some((s) => s.list.length > 0 || (s.optionalLists || []).some((ol) => ol.list.length > 0)) && (
              <p style={{ color: '#fff' }}>No supreme division results yet.</p>
            )}
          </>
        ) : (
          <>
            <div style={{ marginBottom: 40 }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Mandatory competition</h3>
              <p style={{ fontSize: 14, color: '#fff', margin: '0 0 16px 0' }}>Scores from mandatory areas count toward the overall tally.</p>
              {mandatoryAreaLists.map(({ area, list }) => {
                const filtered = filterByDivision(list, divisionId)
                return (
                  <div key={area.id} style={{ marginBottom: 24 }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>{area.name}</h4>
                    {filtered.length === 0 ? (
                      <p style={{ fontSize: 14, margin: 0, color: '#fff' }}>No scores yet for this area.</p>
                    ) : (
                      renderList(filtered)
                    )}
                  </div>
                )
              })}
              {mandatoryAreaLists.length === 0 && (
                <p style={{ fontSize: 14, margin: 0, color: '#fff' }}>No mandatory areas with scores yet.</p>
              )}
              <div style={{ marginTop: 24 }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>Overall (combined mandatory areas)</h4>
                {filterByDivision(overallList, divisionId).length === 0 ? (
                  <p style={{ fontSize: 14, margin: 0, color: '#fff' }}>
                    Overall results appear when at least one judge has finished scoring all mandatory areas.
                  </p>
                ) : (
                  renderList(filterByDivision(overallList, divisionId))
                )}
              </div>
            </div>

            {optionalAreaLists.length > 0 && (
              <div style={{ marginBottom: 40 }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Optional competition</h3>
                <p style={{ fontSize: 14, color: '#fff', margin: '0 0 16px 0' }}>Scores from optional areas are reported separately and do not count toward the overall tally.</p>
                {optionalAreaLists.map(({ area, list }) => {
                  const filtered = filterByDivision(list, divisionId)
                  return (
                    <div key={area.id} style={{ marginBottom: 24 }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>{area.name}</h4>
                      {filtered.length === 0 ? (
                        <p style={{ fontSize: 14, margin: 0, color: '#fff' }}>No scores yet for this area.</p>
                      ) : (
                        renderList(filtered)
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
    </div>
  )
}
