import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { collection, getDocs, doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, goldLight } from '../theme'

/** Parse event date string to Date for comparison. Handles ISO (YYYY-MM-DD) and common formats. */
function parseEventDate(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  return isNaN(d.getTime()) ? null : d
}

function isEventUpcoming(ev) {
  const d = parseEventDate(ev.date)
  if (!d) return true
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return d >= today
}

export default function PageantDatabase() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('upcoming')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const [eventsSnap, usersSnap] = await Promise.all([
          getDocs(collection(db, 'events')),
          getDocs(collection(db, 'users')),
        ])
        const eventsList = eventsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        eventsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventsList)

        const usersMap = {}
        usersSnap.docs.forEach((d) => { usersMap[d.id] = d.data() })
        setUsers(usersMap)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  const searchWords = useMemo(() =>
    (searchQuery || '').trim().toLowerCase().split(/\s+/).filter((w) => w.length > 0),
  [searchQuery])

  const { upcoming, past } = useMemo(() => {
    const up = events.filter(isEventUpcoming)
    const pa = events.filter((ev) => !isEventUpcoming(ev))
    return { upcoming: up, past: pa }
  }, [events])

  const filterBySearch = (list) => {
    if (searchWords.length === 0) return list
    return list.filter((ev) => {
      const director = users[ev.directorId]
      const directorName = (director?.username || '').toLowerCase()
      const searchable = [ev.name || '', ev.location || '', ev.date || '', directorName].join(' ').toLowerCase()
      return searchWords.some((word) => searchable.includes(word))
    })
  }

  const displayedEvents = useMemo(() => {
    const list = activeTab === 'upcoming' ? upcoming : past
    return filterBySearch(list)
  }, [activeTab, upcoming, past, searchWords, users])

  const boxStyle = {
    padding: 20,
    marginBottom: 12,
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }

  if (!userId) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
        <p>Sign in to browse the Pageant Database.</p>
        <Link to="/login" style={{ color: goldLight, textDecoration: 'underline' }}>Log in</Link>
      </div>
    )
  }

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>

  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '0 auto' }}>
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

      <h1 style={{ color: goldLight, fontSize: 24, marginBottom: 8 }}>Pageant Database</h1>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 24, fontSize: 15 }}>
        Explore upcoming events, past results, contestant profiles, director pages, and vendor directories.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          type="button"
          onClick={() => setActiveTab('upcoming')}
          style={{
            padding: '10px 20px',
            background: activeTab === 'upcoming' ? goldLight : 'rgba(255,255,255,0.1)',
            color: activeTab === 'upcoming' ? '#1a1428' : '#fff',
            border: `1px solid ${activeTab === 'upcoming' ? 'rgba(255,255,255,0.4)' : 'rgba(201,162,39,0.4)'}`,
            borderRadius: 12,
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('past')}
          style={{
            padding: '10px 20px',
            background: activeTab === 'past' ? goldLight : 'rgba(255,255,255,0.1)',
            color: activeTab === 'past' ? '#1a1428' : '#fff',
            border: `1px solid ${activeTab === 'past' ? 'rgba(255,255,255,0.4)' : 'rgba(201,162,39,0.4)'}`,
            borderRadius: 12,
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Past Results ({past.length})
        </button>
      </div>

      <input
        id="pageant-database-search"
        name="search"
        aria-label="Search events, directors, locations"
        type="text"
        placeholder="Search events, directors, locations…"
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

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <Link
          to="/user/marketplace/vendors"
          style={{
            ...boxStyle,
            flex: 1,
            minWidth: 140,
            textDecoration: 'none',
            color: 'inherit',
            cursor: 'pointer',
          }}
        >
          <strong style={{ color: '#fff' }}>Vendor Directories</strong>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
            Browse gown designers, makeup artists, photographers, coaches, and more
          </p>
        </Link>
        <Link
          to="/user/leaderboard"
          style={{
            ...boxStyle,
            flex: 1,
            minWidth: 140,
            textDecoration: 'none',
            color: 'inherit',
            cursor: 'pointer',
          }}
        >
          <strong style={{ color: '#fff' }}>Fan Leaderboards</strong>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
            View audience vote rankings by event
          </p>
        </Link>
      </div>

      {displayedEvents.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
            {events.length === 0
              ? 'No pageants in the database yet. Check back later!'
              : activeTab === 'upcoming'
                ? 'No upcoming events match your search.'
                : 'No past events match your search.'}
          </p>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left' }}>
          {displayedEvents.map((ev) => {
            const director = users[ev.directorId]
            const directorUsername = director?.username || 'Director'
            return (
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
                <strong style={{ color: '#fff', fontSize: 16 }}>{ev.name}</strong>
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 6 }}>
                  {ev.date}
                  {ev.location ? ` · ${ev.location}` : ''}
                </div>
                {ev.directorId && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); navigate(`/user/profile/${ev.directorId}`) }}
                    style={{
                      marginTop: 10,
                      padding: '6px 12px',
                      background: 'rgba(255,255,255,0.15)',
                      color: goldLight,
                      border: '1px solid rgba(201,162,39,0.4)',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    Director: @{directorUsername}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
