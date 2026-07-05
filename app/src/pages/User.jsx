import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { cardGlass, gold, goldLight, goldDark, fontSerif } from '../theme'
import SkeletonLoader from '../components/SkeletonLoader'

const CROWN_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5z" />
  </svg>
)

const BAG_SVG = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

const DRESS_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M12 2c2 0 4 2 4 4v2h2c1 0 2 1 2 2v10H4V10c0-1 1-2 2-2h2V6c0-2 2-4 4-4z" />
    <path d="M8 8h8" />
  </svg>
)

const SOCIAL_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="3" />
    <line x1="12" y1="2" x2="12" y2="6" />
    <line x1="12" y1="18" x2="12" y2="22" />
    <line x1="2" y1="12" x2="6" y2="12" />
    <line x1="18" y1="12" x2="22" y2="12" />
    <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
    <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
    <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
    <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
  </svg>
)

export default function User() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [favoritedDirectorIds, setFavoritedDirectorIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showDiscover, setShowDiscover] = useState(false)
  const [showLanding, setShowLanding] = useState(true)
  const [togglingId, setTogglingId] = useState(null)
  const [firstName, setFirstName] = useState('')

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const [eventsSnap, usersSnap, userSnap, privateSnap] = await Promise.all([
          getDocs(collection(db, 'events')),
          getDocs(collection(db, 'users')),
          getDoc(doc(db, 'users', userId)),
          getDoc(doc(db, 'users', userId, 'private', 'profile')).catch(() => null),
        ])
        const eventsList = eventsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        eventsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventsList)

        const usersList = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        setUsers(usersList)

        const fav = userSnap.exists() ? (userSnap.data().favoritedDirectorIds || []) : []
        setFavoritedDirectorIds(Array.isArray(fav) ? fav : [])

        const ud = userSnap.exists() ? userSnap.data() : {}
        const priv = privateSnap?.exists() ? privateSnap.data() : {}
        setFirstName(priv?.firstName || ud?.firstName || '')
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  useEffect(() => {
    if (!loading && favoritedDirectorIds.length === 0 && !showLanding) setShowDiscover(true)
  }, [loading, favoritedDirectorIds.length, showLanding])

  const directorsWithEvents = useMemo(() => {
    const byDirector = {}
    events.forEach((ev) => {
      const did = ev.directorId
      if (!did) return
      if (!byDirector[did]) byDirector[did] = { directorId: did, events: [] }
      byDirector[did].events.push(ev)
    })
    return Object.values(byDirector).map((d) => {
      const u = users.find((x) => x.id === d.directorId)
      const displayName = u?.username || 'Director'
      return {
        directorId: d.directorId,
        displayName,
        username: u?.username,
        eventCount: d.events.length,
        events: d.events.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
      }
    })
  }, [events, users])

  const searchWords = useMemo(() => {
    return (searchQuery || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 0)
  }, [searchQuery])

  const filteredEvents = useMemo(() => {
    if (searchWords.length === 0) return []
    return events.filter((ev) => {
      const director = users.find((u) => u.id === ev.directorId)
      const directorName = (director?.username || '').toLowerCase()
      const searchable = [
        ev.name || '',
        ev.location || '',
        ev.date || '',
        directorName,
      ].join(' ').toLowerCase()
      return searchWords.some((word) => searchable.includes(word))
    })
  }, [events, users, searchWords])

  const myEvents = useMemo(() => {
    if (favoritedDirectorIds.length === 0) return []
    return events
      .filter((ev) => ev.directorId && favoritedDirectorIds.includes(ev.directorId))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
  }, [events, favoritedDirectorIds])

  const favoritedDirectors = useMemo(() => {
    return directorsWithEvents.filter((d) => favoritedDirectorIds.includes(d.directorId))
  }, [directorsWithEvents, favoritedDirectorIds])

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

  const displayName = firstName || 'there'

  if (loading) return (
    <div style={{ padding: 24, maxWidth: 600, margin: '0 auto', color: '#fff' }}>
      <div style={{ ...cardGlass, padding: 20, marginBottom: 24, borderRadius: 20 }}>
        <SkeletonLoader variant="list" lines={4} />
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="ch-skeleton" style={{ height: 64, borderRadius: 12 }} />)}
        </div>
      </div>
    </div>
  )

  if (showLanding && !showDiscover) {
    return (
      <div
        style={{
          width: '100%',
          maxWidth: 640,
          margin: '0 auto',
          position: 'relative',
          zIndex: 10,
        }}
      >
        {/* Hero section — text cushioned under crown in background */}
        <div style={{ padding: 24, paddingTop: 'min(200px, 42vh)', textAlign: 'center' }}>
          <h1
            style={{
              color: '#fff',
              fontFamily: fontSerif,
              fontSize: 'clamp(28px, 6vw, 38px)',
              marginBottom: 8,
              fontWeight: 700,
            }}
          >
            Welcome back, {displayName}!
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.98)', fontSize: 20, marginBottom: 8, fontWeight: 600 }}>
            Ready to crown your favorites today?
          </p>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 32 }}>
            Vote for your favorites, see fan leaderboards, shop gowns & services, connect with the pageant community
          </p>

          <div style={{ display: 'flex', flexDirection: 'row', gap: 14, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: 48 }}>
            <button
              onClick={() => { setShowLanding(false); setShowDiscover(true) }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 28px',
                backgroundImage: 'url(/card-judge-glitter.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: '#1a1a2e',
                border: '2px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                fontSize: 16,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(201,162,39,0.4)',
              }}
            >
              {CROWN_SVG}
              Vote for your Favorite Contestant
            </button>
            <button
              onClick={() => navigate('/user/marketplace')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 28px',
                background: 'linear-gradient(135deg, #e91e8c 0%, #ad1a6b 100%)',
                color: '#fff',
                border: '2px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                fontSize: 16,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(233,30,140,0.3)',
              }}
            >
              {BAG_SVG}
              Browse the Marketplace
            </button>
          </div>
        </div>

        {/* Cards section — director-style cardGlass formatting */}
        <div
          style={{
            padding: 28,
            marginTop: 0,
            maxWidth: 640,
            marginLeft: 'auto',
            marginRight: 'auto',
            overflow: 'hidden',
            ...cardGlass,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingLeft: 4,
            paddingRight: 4 }}>
            <h2 style={{ fontSize: 17, color: goldLight, margin: 0, fontWeight: 700 }}>Quick Action Cards</h2>
            <h2 style={{ fontSize: 17, color: goldLight, margin: 0, fontWeight: 700 }}>Social & Discovery</h2>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 20 }}>
            <button
              onClick={() => { setShowLanding(false); setShowDiscover(true) }}
              style={{
                width: 160,
                minHeight: 150,
                padding: 20,
                backgroundImage: 'url(/card-judge-glitter.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                color: '#1a1a2e',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {CROWN_SVG}
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', color: '#1a1a2e' }}>Vote for your Favorite Contestant</span>
            </button>
            <button
              onClick={() => navigate('/user/leaderboard')}
              style={{
                width: 160,
                minHeight: 150,
                padding: 20,
                backgroundImage: 'url(/card-fan-glitter.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {DRESS_SVG}
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Fan Leaderboards</span>
            </button>
            <button
              onClick={() => navigate('/user/marketplace')}
              style={{
                width: 160,
                minHeight: 150,
                padding: 20,
                backgroundImage: 'url(/card-marketplace-glitter.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {DRESS_SVG}
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Pageant Marketplace</span>
            </button>
            <button
              onClick={() => navigate(`/user/profile/${userId}`)}
              style={{
                width: 160,
                minHeight: 150,
                padding: 20,
                backgroundImage: 'url(/card-social-glitter.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: 16,
                color: '#1a1a2e',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              <span style={{ color: '#1a1a2e', display: 'flex' }}>{SOCIAL_SVG}</span>
              <span style={{ fontSize: 13, fontWeight: 600, textAlign: 'center', color: '#1a1a2e' }}>What&apos;s Happening in Pageantry</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 24,
        maxWidth: 600,
        margin: '0 auto',
        textAlign: 'center',
        position: 'relative',
        zIndex: 10,
        pointerEvents: 'auto',
        isolation: 'isolate',
      }}
    >
      <button
        onClick={() => { setShowLanding(true); setShowDiscover(false) }}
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
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        }}
      >
        ← Back to Home
      </button>

      <div style={{ ...cardGlass, padding: 20, marginBottom: 24, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }}>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)', fontSize: 15 }}>
          Follow directors to see their events. Your feed shows only events from directors you follow.
        </p>
      </div>

      <div style={{ marginBottom: 24 }}>
        <input
          id="search-pageants-events"
          name="searchPageants"
          type="text"
          placeholder="Search pageants or events…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search pageants or events"
          style={{
            width: '100%',
            padding: 14,
            fontSize: 16,
            border: `2px solid ${gold}`,
            borderRadius: 12,
            background: 'rgba(0,0,0,0.2)',
            color: '#fff',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 24, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={() => setShowDiscover(false)}
          style={{
            padding: '12px 24px',
            background: showDiscover ? 'rgba(255,255,255,0.1)' : goldLight,
            color: showDiscover ? 'rgba(255,255,255,0.9)' : '#1a1a2e',
            border: `2px solid ${showDiscover ? 'rgba(255,255,255,0.3)' : goldDark}`,
            borderRadius: 12,
            cursor: 'pointer',
            fontWeight: showDiscover ? 500 : 600,
            fontSize: 15,
          }}
        >
          Your Events
        </button>
            <button
              onClick={() => setShowDiscover(true)}
              style={{
                padding: '12px 24px',
                background: showDiscover ? goldLight : 'rgba(255,255,255,0.1)',
                color: showDiscover ? '#1a1a2e' : 'rgba(255,255,255,0.9)',
                border: `2px solid ${showDiscover ? goldDark : 'rgba(255,255,255,0.3)'}`,
                borderRadius: 12,
                cursor: 'pointer',
                fontWeight: showDiscover ? 600 : 500,
                fontSize: 15,
              }}
            >
              Find Your Pageant
            </button>
            <button
              onClick={() => navigate('/user/browse')}
              style={{
                padding: '12px 24px',
                background: 'rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.9)',
                border: '2px solid rgba(255,255,255,0.3)',
                borderRadius: 12,
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: 15,
              }}
            >
              Browse events
            </button>
          </div>

      {!showDiscover ? (
        <>
          <h2 style={{ fontSize: 18, color: goldLight, marginBottom: 12, textAlign: 'left' }}>Your Events</h2>
          {favoritedDirectorIds.length === 0 ? (
            <div style={{ ...boxStyle, padding: 32, textAlign: 'center', border: '1px dashed rgba(201,162,39,0.4)' }}>
              <p style={{ margin: '0 0 12px 0', fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>No events yet</p>
              <p style={{ margin: '0 0 20px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                Follow directors to see their events in your feed. Search pageants below and tap Save to follow.
              </p>
              <button
                onClick={() => setShowDiscover(true)}
                style={{ padding: '12px 24px', background: 'var(--ch-gold)', color: '#1a1428', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer', fontSize: 15 }}
              >
                Find Your Pageant
              </button>
            </div>
          ) : myEvents.length === 0 ? (
            <div style={boxStyle}>
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No upcoming events from your followed directors. Check back later.</p>
            </div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left' }}>
              {myEvents.map((ev) => (
                <li
                  key={ev.id}
                  onClick={() => navigate(`/user/event/${ev.id}`)}
                  style={{ ...boxStyle, cursor: 'pointer', transition: 'transform 0.15s, border-color 0.15s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'rgba(201,162,39,0.5)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = 'rgba(201,162,39,0.25)' }}
                >
                  <strong>{ev.name}</strong>
                  <br />
                  <span style={{ fontSize: 14, opacity: 0.9 }}>{ev.date} · {ev.location || 'No location'}</span>
                </li>
              ))}
            </ul>
          )}

          {favoritedDirectorIds.length > 0 && (
            <>
              <h2 style={{ fontSize: 18, color: goldLight, marginBottom: 12, marginTop: 32, textAlign: 'left' }}>Following</h2>
              <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left' }}>
                {favoritedDirectors.map((d) => (
                  <li
                    key={d.directorId}
                    style={{
                      ...boxStyle,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong>{d.displayName}</strong>
                      {d.username && <span style={{ opacity: 0.85, marginLeft: 8 }}>@{d.username}</span>}
                      <br />
                      <span style={{ fontSize: 14, opacity: 0.85 }}>{d.eventCount} event{d.eventCount !== 1 ? 's' : ''}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(d.directorId) }}
                      disabled={togglingId === d.directorId}
                      style={{
                        padding: '6px 12px',
                        background: '#c00',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        cursor: togglingId === d.directorId ? 'not-allowed' : 'pointer',
                        fontSize: 14,
                      }}
                    >
                      {togglingId === d.directorId ? '…' : 'Unfollow'}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <>
          <h2 style={{ fontSize: 18, color: goldLight, marginBottom: 12, textAlign: 'left' }}>Find Your Pageant</h2>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16, textAlign: 'left' }}>
            Search all pageants and events. Results show any event matching your search words.
          </p>
          {filteredEvents.length === 0 ? (
            <div style={boxStyle}>
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
                {searchWords.length === 0 ? 'Enter a search above to find pageants and events.' : 'No pageants or events match your search.'}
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
                      <strong>{ev.name}</strong>
                      <br />
                      <span style={{ fontSize: 14, opacity: 0.9 }}>{ev.date}{ev.location ? ` · ${ev.location}` : ''}</span>
                      {director?.username && (
                        <span style={{ display: 'block', fontSize: 13, opacity: 0.8, marginTop: 4 }}>@{director.username}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); ev.directorId && toggleFavorite(ev.directorId) }}
                      disabled={togglingId === ev.directorId || !ev.directorId}
                      style={{
                        padding: '10px 18px',
                        background: isSaved ? 'rgba(100,160,80,0.6)' : goldLight,
                        color: isSaved ? '#fff' : '#1a1a2e',
                        border: `2px solid ${isSaved ? 'rgba(100,160,80,0.8)' : goldDark}`,
                        borderRadius: 10,
                        cursor: togglingId === ev.directorId ? 'not-allowed' : 'pointer',
                        fontSize: 14,
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      {togglingId === ev.directorId ? '…' : isSaved ? '✓ Saved' : 'Save Event'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <button
        onClick={() => signOut(auth)}
        style={{ marginTop: 32, padding: '10px 24px', background: 'rgba(0,0,0,0.3)', color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, cursor: 'pointer', fontSize: 14 }}
      >
        Sign out
      </button>
    </div>
  )
}
