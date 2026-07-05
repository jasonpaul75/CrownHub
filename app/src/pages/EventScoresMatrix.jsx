import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'

export default function EventScoresMatrix() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [judges, setJudges] = useState([])
  const [areaResults, setAreaResults] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [eventSnap, contestantsSnap, areasSnap, judgesSnap, resultsSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'areaResults')),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setJudges(judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreaResults(resultsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  if (loading) return <div style={{ padding: 'clamp(12px, 4vw, 24px)', textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!event) return <div style={{ padding: 'clamp(12px, 4vw, 24px)', textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (auth.currentUser?.uid !== event.directorId) {
    return <div style={{ padding: 'clamp(12px, 4vw, 24px)', textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>
  }
  if (!hasEventAccess) return <DirectorUpgradePrompt />

  // Build lookup: (contestantId, judgeId, areaId) -> totalScore
  const scoreLookup = {}
  for (const res of areaResults) {
    for (const r of res.rankings || []) {
      const key = `${r.contestantId}_${res.judgeId}_${res.areaId}`
      scoreLookup[key] = r.totalScore
    }
  }

  // Judge email -> number: use assigned judges first, then assign numbers to any judges only in areaResults
  const judgeEmailToNumber = {}
  const sortedJudges = [...judges].sort((a, b) => (a.number || 999) - (b.number || 999))
  sortedJudges.forEach((j) => {
    if (j.email) judgeEmailToNumber[j.email.toLowerCase()] = j.number
  })
  let nextNum = Math.max(0, ...Object.values(judgeEmailToNumber).filter((n) => typeof n === 'number')) + 1
  for (const res of areaResults) {
    const email = (res.judgeEmail || '').toLowerCase() || `_unknown_${res.judgeId}`
    if (judgeEmailToNumber[email] == null) {
      judgeEmailToNumber[email] = nextNum++
    }
  }

  // Column definitions: (area, judge) pairs, sorted by area then judge number
  const columns = []
  for (const area of areas) {
    const resultsForArea = areaResults.filter((r) => r.areaId === area.id)
    const withNumber = resultsForArea.map((res) => {
      const lookupKey = (res.judgeEmail || '').toLowerCase() || `_unknown_${res.judgeId}`
      return { res, judgeNumber: judgeEmailToNumber[lookupKey] ?? 999 }
    })
    withNumber.sort((a, b) => a.judgeNumber - b.judgeNumber)
    for (const { res } of withNumber) {
      const lookupKey = (res.judgeEmail || '').toLowerCase() || `_unknown_${res.judgeId}`
      const num = judgeEmailToNumber[lookupKey]
      columns.push({ area, judgeId: res.judgeId, judgeEmail: res.judgeEmail || 'Unknown', judgeName: res.judgeName, judgeLabel: num != null ? `Judge #${num}` : 'Judge' })
    }
  }

  const sortedContestants = [...contestants].sort((a, b) => (a.number || 0) - (b.number || 0))

  const btnSecondary = { padding: '8px 16px', background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }
  const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 14 }
  const thStyle = { padding: '10px 12px', textAlign: 'left', background: 'rgba(60,45,90,0.8)', border: '1px solid rgba(201,162,39,0.4)', fontWeight: 600, color: '#fff' }
  const tdStyle = { padding: '10px 12px', border: '1px solid rgba(201,162,39,0.4)', color: '#fff' }

  return (
    <div className="print-matrix" style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 1200, width: '100%', margin: '0 auto', overflowX: 'auto', textAlign: 'center', color: '#fff' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-matrix { background: #fff !important; color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-matrix h1, .print-matrix h2, .print-matrix h3, .print-matrix h4 { color: #1a1a2e !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-matrix p, .print-matrix td, .print-matrix th, .print-matrix span { color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-matrix table { font-family: Arial, Helvetica, sans-serif !important; }
          .print-matrix table th { background: #f5f5f5 !important; color: #333 !important; border-color: #999 !important; }
          .print-matrix table td { color: #333 !important; border-color: #ddd !important; }
          .print-matrix > div:not(.no-print) { background: #fff !important; border-color: #ddd !important; }
          body { background: #fff !important; font-family: Arial, Helvetica, sans-serif !important; }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 24 }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={{ ...btnSecondary, marginRight: 8 }}>
          ← Back to score results
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}/scores/raw`)} style={{ ...btnSecondary, marginRight: 8 }}>
          Raw data
        </button>
        <button onClick={() => navigate('/director')} style={{ ...btnSecondary, marginRight: 8 }}>
          Dashboard
        </button>
        {columns.length > 0 && (
          <button onClick={() => window.print()} style={{ padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
            Print / Save as PDF
          </button>
        )}
      </div>

      <h1 style={{ marginTop: 0 }}>{event.name}</h1>
      <h2 style={{ fontSize: 20, marginBottom: 24 }}>Judges matrix</h2>
      <p style={{ marginBottom: 24 }}>
        Each cell shows a contestant&apos;s total score from that judge for that area of competition.
      </p>

      {columns.length === 0 && (
        <p>No scores yet. Judges must complete scoring and click &apos;Finish scoring&apos; for each area.</p>
      )}
      {columns.length > 0 && (
        <div style={{ background: 'rgba(80,60,120,0.5)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', overflow: 'auto', margin: '0 auto', maxWidth: 1200, color: '#fff' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Contestant</th>
                {columns.map((col, i) => (
                  <th key={i} style={thStyle} title={col.judgeName || col.judgeEmail}>
                    {col.area.name} — {col.judgeLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedContestants.map((c) => (
                <tr key={c.id}>
                  <td style={tdStyle}>
                    {c.name}
                    {c.number ? ` (#${c.number})` : ''}
                  </td>
                  {columns.map((col, i) => {
                    const key = `${c.id}_${col.judgeId}_${col.area.id}`
                    const score = scoreLookup[key]
                    return (
                      <td key={i} style={tdStyle}>
                        {score != null ? score.toFixed(2) : '—'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
    </div>
  )
}
