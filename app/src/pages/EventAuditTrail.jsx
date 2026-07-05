import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { getAuditLog } from '../lib/auditLog'
import { cardGlass } from '../theme'

const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }

const ACTION_LABELS = {
  deduction_save: 'Point deduction saved',
  deduction_remove: 'Point deduction removed',
  contestant_add: 'Contestant added',
  contestant_update: 'Contestant updated',
  contestant_remove: 'Contestant removed',
  contestant_supreme: 'Supreme eligibility changed',
  recompute_results: 'Area results refreshed',
  scoring_range: 'Scoring range updated',
  supreme_division_add: 'Supreme division added',
  supreme_division_update: 'Supreme division updated',
  supreme_division_remove: 'Supreme division removed',
}

function formatDetails(details) {
  if (!details || Object.keys(details).length === 0) return ''
  const parts = []
  if (details.contestantName) parts.push(`Contestant: ${details.contestantName}`)
  if (details.areaName) parts.push(`Area: ${details.areaName}`)
  if (details.deduction != null) parts.push(`Deduction: ${details.deduction}`)
  if (details.comment) parts.push(`Comment: ${details.comment}`)
  if (details.contestantId) parts.push(`ID: ${details.contestantId}`)
  if (details.areaId) parts.push(`Area ID: ${details.areaId}`)
  if (details.scoresRemoved != null && details.scoresRemoved > 0) {
    parts.push(`Scores removed: ${details.scoresRemoved}`)
  }
  if (details.deductionsRemoved != null && details.deductionsRemoved > 0) {
    parts.push(`Deductions removed: ${details.deductionsRemoved}`)
  }
  if (details.supreme != null) parts.push(`Supreme: ${details.supreme}`)
  if (details.scoringMin != null) parts.push(`Min: ${details.scoringMin}`)
  if (details.scoringMax != null) parts.push(`Max: ${details.scoringMax}`)
  return parts.join(' · ')
}

function formatDate(d) {
  if (!d) return '—'
  const date = d instanceof Date ? d : (d?.toDate ? d.toDate() : new Date(d))
  return date.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'medium' })
}

export default function EventAuditTrail() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [eventSnap, logEntries] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getAuditLog(eventId, 150),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setEntries(logEntries)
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

  const box = { padding: 24, marginBottom: 24, ...cardGlass, borderRadius: 20 }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 700, margin: '0 auto', color: '#fff' }}>
      <div className="no-print" style={{ marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => navigate(`/director/event/${eventId}/scores`)} style={btnSecondary}>
          ← Back to results
        </button>
      </div>

      <div style={box}>
        <h1 style={{ margin: '0 0 8px 0', fontSize: 22 }}>{event.name}</h1>
        <h2 style={{ margin: '0 0 20px 0', fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Audit trail</h2>
        <p style={{ margin: '0 0 20px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
          Chronological log of director actions (deductions, contestant changes, refreshes, etc.) for transparency and accountability.
        </p>

        {entries.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.8)', margin: 0 }}>No audit entries yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {entries.map((entry) => (
              <li
                key={entry.id}
                style={{
                  padding: '12px 16px',
                  marginBottom: 8,
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: 10,
                  borderLeft: '4px solid var(--ch-gold)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 15 }}>
                    {ACTION_LABELS[entry.action] || entry.action}
                  </span>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', whiteSpace: 'nowrap' }}>
                    {formatDate(entry.createdAt)}
                  </span>
                </div>
                {entry.userEmail && (
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
                    by {entry.userEmail}
                  </div>
                )}
                {formatDetails(entry.details) && (
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 6 }}>
                    {formatDetails(entry.details)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button className="no-print" onClick={() => signOut(auth)} style={{ marginTop: 32, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
        Sign out
      </button>
    </div>
  )
}
