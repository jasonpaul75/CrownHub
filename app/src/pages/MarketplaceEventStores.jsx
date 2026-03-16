import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight } from '../theme'

const BAG_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

export default function MarketplaceEventStores() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [usersMap, setUsersMap] = useState({})
  const [favoritedDirectorIds, setFavoritedDirectorIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [eventsSnap, userSnap] = await Promise.all([
          getDocs(query(collection(db, 'events'), where('publicStoreEnabled', '==', true))),
          userId ? getDoc(doc(db, 'users', userId)) : Promise.resolve({ exists: () => false }),
        ])
        const eventsList = eventsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        eventsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventsList)

        const fav = userSnap?.exists?.() ? (userSnap.data().favoritedDirectorIds || []) : []
        setFavoritedDirectorIds(Array.isArray(fav) ? fav : [])

        const directorIds = [...new Set(eventsList.map((e) => e.directorId).filter(Boolean))]
        const users = await Promise.all(directorIds.map((id) => getDoc(doc(db, 'users', id))))
        const map = {}
        users.forEach((u) => {
          if (u.exists()) map[u.id] = u.data()
        })
        setUsersMap(map)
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

  const filteredEvents = useMemo(() => {
    if (searchWords.length === 0) return []
    return events.filter((ev) => {
      const director = ev.directorId ? usersMap[ev.directorId] : null
      const directorName = (director?.username || '').toLowerCase()
      const searchable = [ev.name || '', ev.location || '', ev.date || '', directorName].join(' ').toLowerCase()
      return searchWords.some((word) => searchable.includes(word))
    })
  }, [events, usersMap, searchWords])

  const followedEvents = useMemo(() => {
    if (favoritedDirectorIds.length === 0) return []
    return events.filter((ev) => ev.directorId && favoritedDirectorIds.includes(ev.directorId))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
  }, [events, favoritedDirectorIds])

  const boxStyle = { maxWidth: 640, width: '100%', margin: '0 auto 24px', padding: 24, ...cardGlass, borderRadius: 20, boxSizing: 'border-box' }

  return (
    <div style={{ maxWidth: 800, width: '100%' }}>
      <button
        onClick={() => navigate('/user/marketplace')}
        style={{ position: 'fixed', top: 'calc(64px + env(safe-area-inset-top))', left: 'max(12px, env(safe-area-inset-left))', zIndex: 99998, padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}
      >
        ← Marketplace
      </button>

      <div style={{ ...boxStyle, marginTop: 44 }}>
        <h1 style={{ margin: '0 0 8px', fontSize: 24, color: goldLight, fontWeight: 700 }}>Event Stores</h1>
        <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Search for an event to access their store. Followed events and directors appear when search is empty.</p>
        <input
          type="text"
          placeholder="Search events…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: '100%', padding: 14, fontSize: 16, border: '2px solid rgba(201,162,39,0.5)', borderRadius: 12, background: 'rgba(0,0,0,0.2)', color: '#fff', outline: 'none', boxSizing: 'border-box', marginBottom: 16 }}
        />
      </div>

      {loading ? (
        <div style={{ ...boxStyle, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading…</div>
      ) : searchQuery.trim() ? (
        filteredEvents.length === 0 ? (
          <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>No events match your search.</p></div>
        ) : (
          <div style={{ padding: '0 24px 24px', maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredEvents.map((ev) => {
              const director = ev.directorId ? usersMap[ev.directorId] : null
              const directorName = director?.username ? `@${director.username}` : 'Event Director'
              return (
                <Link key={ev.id} to={`/e/${ev.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ padding: 16, background: 'rgba(255,255,255,0.06)', borderRadius: 14, border: '1px solid rgba(201,162,39,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(201,162,39,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: gold }}>{BAG_SVG}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ color: goldLight }}>{ev.name || 'Event'}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{ev.date} · {directorName}</p>
                    </div>
                    <span style={{ padding: '6px 12px', background: 'rgba(201,162,39,0.25)', color: gold, borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Visit →</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )
      ) : favoritedDirectorIds.length === 0 ? (
        <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>Search for an event above, or follow directors from the home page to see their stores here.</p></div>
      ) : followedEvents.length === 0 ? (
        <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>No event stores from directors you follow yet.</p></div>
      ) : (
        <div style={{ padding: '0 24px 24px', maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {followedEvents.map((ev) => {
            const director = ev.directorId ? usersMap[ev.directorId] : null
            const directorName = director?.username ? `@${director.username}` : 'Event Director'
            return (
              <Link key={ev.id} to={`/e/${ev.id}`} style={{ textDecoration: 'none' }}>
                <div style={{ padding: 16, background: 'rgba(255,255,255,0.06)', borderRadius: 14, border: '1px solid rgba(201,162,39,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(201,162,39,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: gold }}>{BAG_SVG}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ color: goldLight }}>{ev.name || 'Event'}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{ev.date} · {directorName}</p>
                  </div>
                  <span style={{ padding: '6px 12px', background: 'rgba(201,162,39,0.25)', color: gold, borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Visit →</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
