import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, goldLight, goldDark, gold } from '../theme'
import SkeletonLoader from '../components/SkeletonLoader'

/** Parse event date string to Date for comparison. Returns null if unparseable. */
function parseEventDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const d = new Date(dateStr.trim())
  return Number.isNaN(d.getTime()) ? null : d
}

/** Check if event date is today or later */
function isUpcoming(dateStr) {
  const d = parseEventDate(dateStr)
  if (!d) return true
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return d >= today
}

export default function EventBrowse() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [favoritedDirectorIds, setFavoritedDirectorIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [upcomingOnly, setUpcomingOnly] = useState(true)
  const [togglingId, setTogglingId] = useState(null)

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const [eventsSnap, usersSnap, userSnap] = await Promise.all([
          getDocs(collection(db, 'events')),
          getDocs(collection(db, 'users')),
          getDoc(doc(db, 'users', userId)),
        ])
        const eventsList = eventsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        setEvents(eventsList)
        setUsers(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        const fav = userSnap.exists() ? (userSnap.data().favoritedDirectorIds || []) : []
        setFavoritedDirectorIds(Array.isArray(fav) ? fav : [])
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  const searchWords = useMemo(() => {
    return (searchQuery || '').trim().toLowerCase().split(/\s+/).filter((w) => w.length > 0)
  }, [searchQuery])

  const filteredEvents = useMemo(() => {
    let list = events
    if (upcomingOnly) {
      list = list.filter((ev) => isUpcoming(ev.date))
    }
    if (searchWords.length > 0) {
      list = list.filter((ev) => {
        const director = users.find((u) => u.id === ev.directorId)
        const searchable = [
          ev.name || '',
          ev.location || '',
          ev.date || '',
          (director?.username || '').toLowerCase(),
        ].join(' ').toLowerCase()
        return searchWords.every((word) => searchable.includes(word))
      })
    }
    list.sort((a, b) => {
      const da = parseEventDate(a.date)
      const db_ = parseEventDate(b.date)
      if (da && db_) return da - db_
      if (da) return -1
      if (db_) return 1
      return (b.createdAt || '').localeCompare(a.createdAt || '')
    })
    return list
  }, [events, users, searchWords, upcomingOnly])

  async function toggleFavorite(directorId) {
    if (!userId) return
    setTogglingId(directorId)
    try {
      const userRef = doc(db, 'users', userId)
      const isFav = favoritedDirectorIds.includes(directorId)
      if (isFav) {
        await updateDoc(userRef, { favoritedDirectorIds: arrayRemove(directorId) })
        setFavoritedDirectorIds((prev) => prev.filter((id) => id !== directorId))
      } else {
        await updateDoc(userRef, { favoritedDirectorIds: arrayUnion(directorId) })
        setFavoritedDirectorIds((prev) => [...prev, directorId])
      }
    } catch (e) {
      console.error(e)
    }
    setTogglingId(null)
  }

  const boxStyle = {
    padding: 20,
    marginBottom: 12,
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }

  if (loading) {
    return (
      <div style={{ padding: 24, maxWidth: 560, margin: '0 auto', color: '#fff' }}>
        <div style={{ ...cardGlass, padding: 20, marginBottom: 24, borderRadius: 20 }}>
          <SkeletonLoader variant="list" lines={3} />
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="ch-skeleton" style={{ height: 80, borderRadius: 12 }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 600, margin: '0 auto', color: '#fff' }}>
      <button
        onClick={() => navigate('/user')}
        style={{
          marginBottom: 24,
          padding: '10px 20px',
          background: 'rgba(26, 20, 40, 0.9)',
          color: goldLight,
          border: `2px solid ${gold}`,
          borderRadius: 12,
          fontSize: 15,
          cursor: 'pointer',
          fontWeight: 600,
        }}
      >
        ← Back to Home
      </button>

      <h1 style={{ fontSize: 24, marginBottom: 8, color: goldLight }}>Browse events</h1>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Discover pageants and events by date, location, or name. View events and follow directors to add them to your feed.
      </p>

      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Search by name, location, or director…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search events"
          style={{
            width: '100%',
            padding: 14,
            fontSize: 16,
            border: '2px solid rgba(201,162,39,0.5)',
            borderRadius: 12,
            background: 'rgba(0,0,0,0.2)',
            color: '#fff',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, cursor: 'pointer', color: 'rgba(255,255,255,0.95)' }}>
        <input
          type="checkbox"
          checked={upcomingOnly}
          onChange={(e) => setUpcomingOnly(e.target.checked)}
          style={{ width: 18, height: 18, accentColor: gold }}
        />
        <span>Upcoming only (date today or later)</span>
      </label>

      {filteredEvents.length === 0 ? (
        <div style={{ ...boxStyle, padding: 32, textAlign: 'center' }}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
            {upcomingOnly && searchWords.length === 0
              ? 'No upcoming events at the moment. Try unchecking "Upcoming only" to see past events.'
              : searchWords.length > 0
                ? 'No events match your search. Try different terms.'
                : 'No events found.'}
          </p>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left' }}>
          {filteredEvents.map((ev) => {
            const director = users.find((u) => u.id === ev.directorId)
            const isSaved = ev.directorId && favoritedDirectorIds.includes(ev.directorId)
            return (
              <li
                key={ev.id}
                style={{
                  ...boxStyle,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.5)' }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.25)' }}
              >
                <div
                  style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}
                  onClick={() => navigate(`/user/event/${ev.id}`)}
                >
                  <strong style={{ fontSize: 17 }}>{ev.name}</strong>
                  <br />
                  <span style={{ fontSize: 14, opacity: 0.9 }}>
                    {ev.date}{ev.location ? ` · ${ev.location}` : ''}
                  </span>
                  {director?.username && (
                    <span style={{ display: 'block', fontSize: 13, opacity: 0.8, marginTop: 4 }}>
                      @{director.username}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/user/event/${ev.id}`)}
                    style={{
                      padding: '10px 18px',
                      background: goldLight,
                      color: '#1a1a2e',
                      border: `2px solid ${goldDark}`,
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); ev.directorId && toggleFavorite(ev.directorId) }}
                    disabled={togglingId === ev.directorId || !ev.directorId}
                    style={{
                      padding: '10px 18px',
                      background: isSaved ? 'rgba(100,160,80,0.6)' : 'rgba(255,255,255,0.15)',
                      color: isSaved ? '#fff' : 'rgba(255,255,255,0.95)',
                      border: `2px solid ${isSaved ? 'rgba(100,160,80,0.8)' : 'rgba(255,255,255,0.3)'}`,
                      borderRadius: 10,
                      cursor: togglingId === ev.directorId ? 'not-allowed' : 'pointer',
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    {togglingId === ev.directorId ? '…' : isSaved ? '✓ Saved' : 'Save'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
