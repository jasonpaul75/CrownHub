import { useState, useEffect, Fragment } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { getCriteriaList } from '../criteriaUtils'

export default function EventContestantScoreSheets() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [judges, setJudges] = useState([])
  const [scores, setScores] = useState([])
  const [deductions, setDeductions] = useState({})
  const [divisions, setDivisions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [eventSnap, contestantsSnap, areasSnap, judgesSnap, scoresSnap, deductionsSnap, divisionsSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'scores')),
          getDocs(collection(db, 'events', eventId, 'deductions')),
          getDocs(collection(db, 'events', eventId, 'divisions')),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setJudges(judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setScores(scoresSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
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

  const minScore = parseFloat(event?.scoringMin) || 0.1
  const judgeById = Object.fromEntries(judges.map((j) => [j.id, j]))
  const areaMap = Object.fromEntries(areas.map((a) => [a.id, a]))
  const divisionMap = Object.fromEntries(divisions.map((d) => [d.id, d]))
  const sortedAreas = [...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const sortedContestants = [...contestants].sort((a, b) => {
    const na = a.number != null && a.number !== '' ? Number(a.number) : 999
    const nb = b.number != null && b.number !== '' ? Number(b.number) : 999
    if (na !== nb) return na - nb
    return (a.name || '').localeCompare(b.name || '')
  })

  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, width: '100%', margin: '0 auto', color: '#fff' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .score-sheet {
            break-after: page;
            background: #fff !important;
            color: #333 !important;
            border-color: #999 !important;
            padding: 24px !important;
            font-family: Arial, Helvetica, sans-serif !important;
          }
          .score-sheet h2, .score-sheet h3, .score-sheet h4, .score-sheet h5 { color: #1a1a2e !important; font-family: Arial, Helvetica, sans-serif !important; }
          .score-sheet p, .score-sheet td, .score-sheet th { color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .score-sheet th { border-color: #999 !important; background: #f5f5f5 !important; }
          .score-sheet td { border-color: #ddd !important; }
          .score-sheet table { font-family: Arial, Helvetica, sans-serif !important; }
          .score-sheet:last-child { break-after: auto; }
          body { background: #fff !important; font-family: Arial, Helvetica, sans-serif !important; }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={btnSecondary}>
          ← Back to results
        </button>
        <button
          onClick={() => window.print()}
          style={{ padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}
        >
          Print contestant score sheets
        </button>
      </div>

      <p className="no-print" style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
        One contestant per page. Each sheet shows that contestant&apos;s scores by judge for each area, with criterion breakdown and any director-applied deductions/comments. Click Print above to print or save as PDF.
      </p>

      {sortedContestants.map((contestant) => {
        const contestantScores = scores.filter((s) => s.contestantId === contestant.id)
        const byArea = {}
        for (const s of contestantScores) {
          const aid = s.areaId
          if (!aid) continue
          if (!byArea[aid]) byArea[aid] = []
          const area = areaMap[aid]
          const criteria = area ? getCriteriaList(area) : []
          const total = criteria.length > 0
            ? criteria.reduce((sum, cr) => sum + (parseFloat(s.scores?.[cr.name] ?? minScore) || 0), 0)
            : Object.values(s.scores || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0)
          const judge = judgeById[s.judgeId]
          const judgeNum = judge?.number != null && judge?.number !== '' ? judge.number : '?'
          byArea[aid].push({
            judgeLabel: `Judge #${judgeNum}`,
            scores: s.scores || {},
            total: Math.round(total * 100) / 100,
            criteria: area ? getCriteriaList(area) : [],
            comment: s.comment || '',
          })
        }

        const division = contestant.divisionId ? divisionMap[contestant.divisionId] : null

        return (
          <div
            key={contestant.id}
            className="score-sheet"
            style={{
              padding: 24,
              marginBottom: 32,
              background: 'rgba(0,0,0,0.2)',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.2)',
              minHeight: 280,
            }}
          >
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ margin: '0 0 4px 0', fontSize: 22 }}>{event.name}</h2>
              {event.date && <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>{event.date}{event.location ? ` · ${event.location}` : ''}</p>}
            </div>

            <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: '2px solid rgba(255,255,255,0.4)' }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 20 }}>
                {contestant.name}
                {contestant.number != null && contestant.number !== '' ? ` (#${contestant.number})` : ''}
              </h3>
              {division && <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Division: {division.name}</p>}
            </div>

            <h4 style={{ margin: '0 0 12px 0', fontSize: 16 }}>Your scores by area</h4>

            {sortedAreas.map((area) => {
              const rows = byArea[area.id] || []
              const dedKey = `${contestant.id}_${area.id}`
              const ded = deductions[dedKey]
              const hasData = rows.length > 0 || ded

              if (!hasData) return null

              const criteria = getCriteriaList(area)

              return (
                <div key={area.id} style={{ marginBottom: 20 }}>
                  <h5 style={{ margin: '0 0 8px 0', fontSize: 15 }}>{area.name}</h5>
                  {rows.length > 0 ? (
                    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <table style={{ width: '100%', minWidth: 300, borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr>
                          <th style={{ padding: '6px 10px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.4)', fontWeight: 600 }}>Judge</th>
                          {criteria.map((cr) => (
                            <th key={cr.name} style={{ padding: '6px 10px', textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.4)', fontWeight: 600 }}>
                              {cr.name}
                            </th>
                          ))}
                          <th style={{ padding: '6px 10px', textAlign: 'right', borderBottom: '1px solid rgba(255,255,255,0.4)', fontWeight: 600 }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r, i) => (
                          <Fragment key={i}>
                            <tr>
                              <td style={{ padding: '6px 10px', borderBottom: r.comment ? 'none' : '1px solid rgba(255,255,255,0.2)' }}>{r.judgeLabel}</td>
                              {criteria.map((cr) => (
                                <td key={cr.name} style={{ padding: '6px 10px', textAlign: 'center', borderBottom: r.comment ? 'none' : '1px solid rgba(255,255,255,0.2)' }}>
                                  {r.scores[cr.name] != null ? parseFloat(r.scores[cr.name]).toFixed(2) : '—'}
                                </td>
                              ))}
                              <td style={{ padding: '6px 10px', textAlign: 'right', borderBottom: r.comment ? 'none' : '1px solid rgba(255,255,255,0.2)', fontWeight: 600 }}>
                                {r.total.toFixed(2)}
                              </td>
                            </tr>
                            {r.comment && (
                              <tr>
                                <td colSpan={criteria.length + 2} style={{ padding: '4px 10px 8px 10px', borderBottom: '1px solid rgba(255,255,255,0.2)', fontSize: 12, fontStyle: 'italic' }}>
                                  Comment: {r.comment} — {r.judgeLabel}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: 13, opacity: 0.9 }}>No scores for this area.</p>
                  )}
                  {ded && (ded.deduction > 0 || ded.comment) && (
                    <div style={{ marginTop: 8, padding: 10, background: 'rgba(0,0,0,0.2)', borderRadius: 8, fontSize: 13 }}>
                      <strong>Deduction:</strong> {ded.deduction > 0 ? `−${Number(ded.deduction).toFixed(2)} points` : 'None'}
                      {ded.comment && (
                        <span>
                          {' — '}
                          <em>{ded.comment}</em>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            {Object.keys(byArea).length === 0 && !Object.keys(deductions).some((k) => k.startsWith(`${contestant.id}_`)) && (
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>No scores recorded yet for this contestant.</p>
            )}
          </div>
        )
      })}

      {sortedContestants.length === 0 && (
        <p style={{ color: '#fff' }}>No contestants in this event.</p>
      )}

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
    </div>
  )
}
