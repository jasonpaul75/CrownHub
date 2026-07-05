import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { getCriteriaList } from '../criteriaUtils'

export default function EventScoresRaw() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [judges, setJudges] = useState([])
  const [scores, setScores] = useState([]) // [{ judgeId, judgeEmail, judgeName, contestantId, areaId, scores: {} }]
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [eventSnap, contestantsSnap, areasSnap, judgesSnap, scoresSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'scores')),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setJudges(judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setScores(scoresSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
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
  const contestantMap = Object.fromEntries(contestants.map((c) => [c.id, c]))
  const areaMap = Object.fromEntries(areas.map((a) => [a.id, a]))
  const judgeById = Object.fromEntries(judges.map((j) => [j.id, j]))
  const judgeByEmail = Object.fromEntries(judges.map((j) => [(j.email || '').toLowerCase(), j]).filter(([e]) => e))

  // Group by judge, then by area, then list contestants with criterion scores + total
  const byJudge = {}
  for (const s of scores) {
    const jid = s.judgeId
    if (!jid) continue
    if (!byJudge[jid]) {
      const jById = judgeById[jid]
      const jByEmail = judgeByEmail[(s.judgeEmail || '').toLowerCase()]
      const j = jById || jByEmail
      byJudge[jid] = {
        judgeEmail: s.judgeEmail || j?.email || 'Unknown',
        judgeName: j?.name || s.judgeName || s.judgeEmail || j?.email || 'Judge',
        areas: {},
      }
    }
    const aid = s.areaId
    if (!aid) continue
    if (!byJudge[jid].areas[aid]) {
      byJudge[jid].areas[aid] = []
    }
    const area = areaMap[aid]
    const criteria = area ? getCriteriaList(area) : []
    const total = criteria.length > 0
      ? criteria.reduce((sum, cr) => sum + (parseFloat(s.scores?.[cr.name] ?? minScore) || 0), 0)
      : Object.values(s.scores || {}).reduce((sum, v) => sum + (parseFloat(v) || 0), 0)
    byJudge[jid].areas[aid].push({
      contestantId: s.contestantId,
      scores: s.scores || {},
      total: Math.round(total * 100) / 100,
      comment: s.comment || '',
    })
  }

  const sortedAreas = [...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const judgeIds = Object.keys(byJudge).sort((a, b) => (byJudge[a].judgeEmail || '').localeCompare(byJudge[b].judgeEmail || ''))

  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }
  const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 13 }
  const thStyle = { padding: '8px 10px', textAlign: 'left', background: 'rgba(0,0,0,0.3)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontWeight: 600 }
  const tdStyle = { padding: '8px 10px', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 960, width: '100%', margin: '0 auto', textAlign: 'center' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-raw, .print-raw * { background: #fff !important; color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-raw h1, .print-raw h2, .print-raw h3, .print-raw h4 { color: #1a1a2e !important; }
          .print-raw table th { background: #f0f0f0 !important; color: #333 !important; border-color: #999 !important; }
          .print-raw table td { color: #333 !important; border-color: #999 !important; }
          .print-raw .judge-block { border-color: #ccc !important; }
          body { background: #fff !important; font-family: Arial, Helvetica, sans-serif !important; }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 24 }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={{ ...btnSecondary, marginRight: 8 }}>
          ← Back to score results
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}/scores/matrix`)} style={{ ...btnSecondary, marginRight: 8 }}>
          Judges matrix
        </button>
        <button onClick={() => navigate('/director')} style={{ ...btnSecondary, marginRight: 8 }}>
          Dashboard
        </button>
        {judgeIds.length > 0 && (
          <button onClick={() => window.print()} style={{ padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
            Print / Save as PDF
          </button>
        )}
      </div>

      <div className="print-raw">
      <h1 style={{ marginTop: 0, color: '#fff' }}>{event.name}</h1>
      <h2 style={{ fontSize: 18, marginBottom: 8, color: '#fff' }}>Raw scores</h2>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
        Every score entered by each judge, per contestant, per area. Criterion breakdown and line total.
      </p>

      {judgeIds.length === 0 ? (
        <p style={{ color: '#fff' }}>No raw scores yet. Judges must save scores for at least one contestant and area.</p>
      ) : (
        judgeIds.map((jid) => {
          const judgeData = byJudge[jid]
          const judgeLabel = judgeData.judgeName || judgeData.judgeEmail || 'Judge'
          return (
            <div key={jid} className="judge-block" style={{ marginBottom: 40, background: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: 20, border: '1px solid rgba(255,255,255,0.2)' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff', borderBottom: '2px solid rgba(255,255,255,0.4)', paddingBottom: 8 }}>
                {judgeLabel}
                {judgeData.judgeEmail && judgeData.judgeEmail !== judgeLabel && (
                  <span style={{ fontSize: 14, fontWeight: 'normal', marginLeft: 8, opacity: 0.9 }}>({judgeData.judgeEmail})</span>
                )}
              </h3>
              {sortedAreas.map((area) => {
                const rows = judgeData.areas[area.id] || []
                if (rows.length === 0) return null
                const criteria = getCriteriaList(area)
                return (
                  <div key={area.id} style={{ marginBottom: 24 }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>{area.name}</h4>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={tableStyle}>
                        <thead>
                          <tr>
                            <th style={thStyle}>Contestant</th>
                            {criteria.map((cr) => (
                              <th key={cr.name} style={thStyle}>{cr.name}</th>
                            ))}
                            <th style={thStyle}>Total</th>
                            <th style={thStyle}>Comment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows
                            .map((r) => ({ ...r, contestant: contestantMap[r.contestantId] }))
                            .sort((a, b) => {
                              const na = a.contestant?.number != null ? Number(a.contestant.number) : 999
                              const nb = b.contestant?.number != null ? Number(b.contestant.number) : 999
                              if (na !== nb) return na - nb
                              return (a.contestant?.name || '').localeCompare(b.contestant?.name || '')
                            })
                            .map((r) => (
                              <tr key={`${r.contestantId}_${area.id}`}>
                                <td style={tdStyle}>
                                  {r.contestant?.name ?? '?'}
                                  {r.contestant?.number != null && r.contestant?.number !== '' ? ` (#${r.contestant.number})` : ''}
                                </td>
                                {criteria.map((cr) => (
                                  <td key={cr.name} style={tdStyle}>
                                    {r.scores[cr.name] != null ? parseFloat(r.scores[cr.name]).toFixed(2) : '—'}
                                  </td>
                                ))}
                                <td style={{ ...tdStyle, fontWeight: 600 }}>{r.total.toFixed(2)}</td>
                                <td style={{ ...tdStyle, maxWidth: 200 }}>{r.comment || '—'}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })
      )}

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
      </div>
    </div>
  )
}
