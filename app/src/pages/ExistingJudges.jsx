import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { useToast } from '../context/ToastContext'

export default function ExistingJudges() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [events, setEvents] = useState([])
  const [judgesByName, setJudgesByName] = useState({}) // { normalizedName: { displayName, events: [{ id, name, date }] } }
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [assigningJudge, setAssigningJudge] = useState(null) // judge name being assigned

  const uid = auth.currentUser?.uid

  useEffect(() => {
    if (!uid) return
    async function load() {
      try {
        const eventsQ = query(collection(db, 'events'), where('directorId', '==', uid))
        const eventsSnap = await getDocs(eventsQ)
        const eventsList = eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        eventsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventsList)

        const map = {}
        for (const ev of eventsList) {
          const judgesSnap = await getDocs(collection(db, 'events', ev.id, 'judges'))
          judgesSnap.docs.forEach((docSnap) => {
            const data = docSnap.data()
            const name = (data.name || '').trim() || 'Unnamed'
            const key = name.toLowerCase()
            if (!map[key]) map[key] = { displayName: name, events: [] }
            if (!map[key].events.some((e) => e.id === ev.id)) {
              map[key].events.push({ id: ev.id, name: ev.name, date: ev.date })
            }
          })
        }
        setJudgesByName(map)
      } catch (e) {
        setMessage(e.message || 'Could not load judges.')
      }
      setLoading(false)
    }
    load()
  }, [uid])

  async function addJudgeToEvent(judgeName, eventId) {
    setAssigningJudge(judgeName)
    setMessage('')
    try {
      const judgesSnap = await getDocs(collection(db, 'events', eventId, 'judges'))
      const existingJudges = judgesSnap.docs.map((d) => d.data())
      const nextNum = existingJudges.length === 0 ? 1 : Math.max(...existingJudges.map((j) => j.number || 0), 0) + 1
      await addDoc(collection(db, 'events', eventId, 'judges'), {
        name: judgeName,
        number: nextNum,
      })
      const ev = events.find((e) => e.id === eventId)
      setJudgesByName((prev) => {
        const key = judgeName.toLowerCase()
        const entry = prev[key] || { displayName: judgeName, events: [] }
        if (entry.events.some((e) => e.id === eventId)) return prev
        return {
          ...prev,
          [key]: {
            ...entry,
            events: [...entry.events, { id: eventId, name: ev?.name, date: ev?.date }].sort((a, b) =>
              (b.date || '').localeCompare(a.date || '')
            ),
          },
        }
      })
      showToast(`"${judgeName}" added to ${ev?.name || 'event'}.`)
    } catch (err) {
      setMessage(err.message || 'Could not add judge to event.')
    }
    setAssigningJudge(null)
  }

  if (!hasEventAccess) return <DirectorUpgradePrompt />

  const judgeEntries = Object.entries(judgesByName).sort((a, b) =>
    a[1].displayName.localeCompare(b[1].displayName)
  )
  const btnPrimary = { padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }
  const btnSecondary = { padding: '8px 16px', background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }

  return (
    <div style={{ padding: 24, maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
      <button onClick={() => navigate('/director')} style={{ ...btnSecondary, marginBottom: 24 }}>
        ← Back to dashboard
      </button>

      <h1 style={{ marginBottom: 8 }}>Existing judges</h1>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>
        View judges and which events they are assigned to. Re-use judges by adding them to additional events.
      </p>

      {message && (
        <p
          style={{
            padding: 12,
            background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)',
            borderRadius: 12,
            marginBottom: 24,
            color: '#fff',
          }}
        >
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading judges…</p>
      ) : judgeEntries.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.9)' }}>No judges yet. Add judges from each event&apos;s detail page.</p>
      ) : (
        <div
          style={{
            background: 'rgba(80,60,120,0.5)',
            borderRadius: 12,
            border: '1px solid rgba(201,162,39,0.5)',
            overflow: 'hidden',
            color: '#fff',
          }}
        >
          {judgeEntries.map(([key, { displayName, events: assignedEvents }]) => {
            const unassignedEvents = events.filter((e) => !assignedEvents.some((a) => a.id === e.id))
            return (
              <div
                key={key}
                style={{
                  padding: 20,
                  borderBottom: '1px solid rgba(201,162,39,0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  alignItems: 'stretch',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 18, color: '#fff' }}>{displayName}</div>
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  <strong>Assigned to:</strong>{' '}
                  {assignedEvents.length === 0 ? (
                    <span>No events</span>
                  ) : (
                    assignedEvents.map((e) => e.name).join(', ')
                  )}
                </div>
                {unassignedEvents.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Add to:</span>
                    {unassignedEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => addJudgeToEvent(displayName, ev.id)}
                        disabled={assigningJudge === displayName}
                        style={{
                          ...btnPrimary,
                          padding: '6px 12px',
                          fontSize: 13,
                          opacity: assigningJudge === displayName ? 0.6 : 1,
                        }}
                      >
                        {assigningJudge === displayName ? 'Adding…' : ev.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <button onClick={() => signOut(auth)} style={{ ...btnSecondary, marginTop: 32 }}>
        Sign out
      </button>
    </div>
  )
}
