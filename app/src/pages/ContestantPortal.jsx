import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collectionGroup, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { gold, cardGlass, fontSerif, fontSans } from '../theme'
import SkeletonLoader from '../components/SkeletonLoader'
import EmptyState from '../components/EmptyState'

export default function ContestantPortal() {
  const navigate = useNavigate()
  const uid = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!uid) return
    async function load() {
      try {
        const q = query(
          collectionGroup(db, 'contestants'),
          where('userId', '==', uid)
        )
        const snap = await getDocs(q)
        const byEvent = {}
        for (const d of snap.docs) {
          const path = d.ref.path
          const parts = path.split('/')
          const eventId = parts[1]
          if (!eventId || parts[0] !== 'events') continue
          if (!byEvent[eventId]) {
            const eventSnap = await getDoc(doc(db, 'events', eventId))
            byEvent[eventId] = {
              id: eventId,
              ...(eventSnap.exists() ? eventSnap.data() : {}),
              contestants: [],
            }
          }
          byEvent[eventId].contestants.push({ id: d.id, ...d.data() })
        }
        const list = Object.values(byEvent).filter((e) => !e.disabled)
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        setEvents(list)
      } catch (e) {
        console.error('Load contestant events:', e)
      }
      setLoading(false)
    }
    load()
  }, [uid])

  if (loading) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <SkeletonLoader lines={6} />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', fontFamily: fontSans }}>
      <h1 style={{ fontFamily: fontSerif, fontWeight: 700, color: gold, margin: '0 0 24px 0', fontSize: 28 }}>
        My contestant events
      </h1>
      {events.length === 0 ? (
        <EmptyState
          icon="event"
          title="No events yet"
          message="You're not registered as a contestant in any events. If a director added you with your email, check your inbox for the registration link."
        />
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {events.map((ev) => (
            <li key={ev.id} style={{ marginBottom: 12 }}>
              <button
                onClick={() => navigate(`/contestant/event/${ev.id}`)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: 20,
                  ...cardGlass,
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: 16,
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                <strong style={{ fontSize: 18, color: '#fff' }}>{ev.name || 'Event'}</strong>
                <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
                  {ev.date} • {ev.location}
                </p>
                <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
                  {ev.contestants?.length} registration{ev.contestants?.length !== 1 ? 's' : ''}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
