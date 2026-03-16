import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, goldLight } from '../theme'

export default function UserLeaderboard() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const eventsSnap = await getDocs(collection(db, 'events'))
        const eventsList = eventsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        eventsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventsList)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  const searchWords = useMemo(() => {
    return (searchQuery || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 0)
  }, [searchQuery])

  const filteredEvents = useMemo(() => {
    if (searchWords.length === 0) return events
    return events.filter((ev) => {
      const name = (ev.name || '').toLowerCase()
      const loc = (ev.location || '').toLowerCase()
      const date = (ev.date || '').toLowerCase()
      const searchable = `${name} ${loc} ${date}`
      return searchWords.some((word) => searchable.includes(word))
    })
  }, [events, searchWords])

  const boxStyle = {
    padding: 20,
    marginBottom: 12,
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>

  return (
    <div style={{ padding: 24, maxWidth: 600, margin: '0 auto' }}>
      <button
        onClick={() => navigate('/user')}
        style={{
          marginBottom: 20,
          padding: '8px 16px',
          background: 'rgba(255,255,255,0.1)',
          color: goldLight,
          border: '1px solid rgba(201,162,39,0.5)',
          borderRadius: 10,
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        ← Back to Home
      </button>

      <h1 style={{ color: goldLight, fontSize: 24, marginBottom: 8 }}>Fan Leaderboards</h1>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 24, fontSize: 15 }}>
        Select an event to view the audience leaderboard. Audience votes are independent of official judging — ranked by votes cast, not part of official results.
      </p>

      <input
        type="text"
        placeholder="Search events…"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{
          width: '100%',
          padding: 14,
          fontSize: 16,
          border: '2px solid rgba(201,162,39,0.5)',
          borderRadius: 12,
          background: 'rgba(0,0,0,0.2)',
          color: '#fff',
          outline: 'none',
          boxSizing: 'border-box',
          marginBottom: 24,
        }}
      />

      {filteredEvents.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
            {events.length === 0
              ? 'No pageants are available yet. Check back later!'
              : 'No events match your search. Try a different search term.'}
          </p>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left' }}>
          {filteredEvents.map((ev) => (
            <li
              key={ev.id}
              onClick={() => navigate(`/user/event/${ev.id}`)}
              style={{
                ...boxStyle,
                cursor: 'pointer',
                transition: 'transform 0.15s, border-color 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.borderColor = 'rgba(201,162,39,0.5)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = ''
                e.currentTarget.style.borderColor = 'rgba(201,162,39,0.25)'
              }}
            >
              <strong>{ev.name}</strong>
              <br />
              <span style={{ fontSize: 14, opacity: 0.9 }}>
                {ev.date}
                {ev.location ? ` · ${ev.location}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
