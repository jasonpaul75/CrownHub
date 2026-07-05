import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, getDocs, collection, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { cardGlass } from '../theme'
import ReportButton from '../components/ReportButton'

export default function UserEvent() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [posts, setPosts] = useState([])
  const [contestants, setContestants] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [myModeratorGroups, setMyModeratorGroups] = useState([])

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const eventSnap = await getDoc(doc(db, 'events', eventId))
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })

        const [postsSnap, contestantsSnap, groupsSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'posts')),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'groups')),
        ])

        const postsList = postsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        postsList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setPosts(postsList)

        const contList = contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        contList.sort((a, b) => {
          const aNum = a.number != null && a.number !== '' ? parseFloat(a.number) : null
          const bNum = b.number != null && b.number !== '' ? parseFloat(b.number) : null
          if (aNum != null && bNum != null) return aNum - bNum
          if (aNum != null) return -1
          if (bNum != null) return 1
          return (a.name || '').localeCompare(b.name || '')
        })
        setContestants(contList)

        const groups = groupsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        const mine = groups.filter((g) => g.moderatorId === auth.currentUser?.uid)
        setMyModeratorGroups(mine)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  // Real-time leaderboard — subscribe to userVotes so leaderboard updates live when votes are cast
  useEffect(() => {
    if (!eventId || contestants.length === 0) return
    const contMap = Object.fromEntries(contestants.map((c) => [c.id, c]))
    const unsub = onSnapshot(collection(db, 'events', eventId, 'userVotes'), (snap) => {
      const totals = {}
      snap.docs.forEach((d) => {
        const votes = d.data().contestantVotes || {}
        Object.entries(votes).forEach(([contestantId, count]) => {
          const n = parseInt(count, 10) || 0
          if (n > 0) totals[contestantId] = (totals[contestantId] || 0) + n
        })
      })
      const lb = Object.entries(totals)
        .filter(([, v]) => v > 0)
        .map(([cid, voteCount]) => ({
          contestantId: cid,
          name: contMap[cid]?.name,
          number: contMap[cid]?.number,
          voteCount,
        }))
        .sort((a, b) => b.voteCount - a.voteCount)
      setLeaderboard(lb)
    }, (err) => console.error('Leaderboard subscription error:', err))
    return () => unsub()
  }, [eventId, contestants])

  const box = {
    padding: 24,
    marginBottom: 24,
    ...cardGlass,
    borderRadius: 20,
  }
  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>

  return (
    <div style={{ padding: 24, maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <button onClick={() => navigate('/user')} style={btnSecondary}>
          ← Back to events
        </button>
        <button onClick={() => signOut(auth)} style={btnSecondary}>
          Sign out
        </button>
      </div>

      <h1 style={{ marginBottom: 16, color: '#fff', fontFamily: 'Impact, "Arial Black", sans-serif', WebkitTextStroke: '0.5px #c9a227', textShadow: '0 0 2px #000, 2px 2px 6px rgba(0,0,0,0.6)' }}>{event.name}</h1>

      {/* Vote button — only when director enabled voting */}
      {event?.votingEnabled ? (
        <div style={{ marginBottom: 24 }}>
          <button
            onClick={() => navigate(`/user/event/${eventId}/score`)}
            style={{
              padding: '16px 32px',
              background: 'linear-gradient(135deg, #c9a227 0%, #e5c76b 100%)',
              color: '#1a1428',
              border: '2px solid #a67c00',
              borderRadius: 12,
              cursor: 'pointer',
              fontSize: 18,
              fontWeight: 700,
              boxShadow: '0 4px 20px rgba(201,162,39,0.5)',
              width: '100%',
              maxWidth: 400,
            }}
          >
            Vote for Your Favorite Contestant →
          </button>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', margin: '12px 0 0 0' }}>
            Vote for your favorite contestants. {event?.votesPerUser ?? 5} FREE votes per event. Audience votes feed the leaderboard — not part of official judging.
          </p>
        </div>
      ) : null}

      <div style={{ ...box, marginBottom: 24 }}>
        <p style={{ margin: '0 0 8px 0' }}><strong>Date:</strong> {event.date}</p>
        <p style={{ margin: '0 0 8px 0' }}><strong>Location:</strong> {event.location || '—'}</p>
        {event.schedule && (
          <p style={{ margin: '8px 0 0 0', whiteSpace: 'pre-wrap' }}><strong>Schedule:</strong><br />{event.schedule}</p>
        )}
      </div>

      {myModeratorGroups.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          {myModeratorGroups.map((g) => (
            <button
              key={g.id}
              onClick={() => navigate(`/user/event/${eventId}/messages/group/${g.id}`)}
              style={{ padding: '12px 24px', background: '#c9a227', color: '#1a1428', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 16, marginRight: 8, marginBottom: 8 }}
            >
              Message {g.name} →
            </button>
          ))}
        </div>
      )}

      <h2 style={{ marginBottom: 16, fontSize: 20, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
        Audience leaderboard
        <span style={{ fontSize: 11, padding: '2px 8px', background: 'rgba(76,175,80,0.9)', color: '#fff', borderRadius: 999, fontWeight: 600, letterSpacing: 0.5 }} title="Updates in real time">LIVE</span>
      </h2>
      <p style={{ fontSize: 14, color: '#fff', marginBottom: 16 }}>
        Ranked by votes cast. Most votes to fewest. Independent of official judging — directors see separate judge results.
      </p>
      {leaderboard.length === 0 ? (
        <div style={box}>
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: '0 0 16px 0' }}>No votes yet. Vote for your favorites to see the audience leaderboard.</p>
          <button
            onClick={() => navigate(`/user/event/${eventId}/score`)}
            style={{
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #c9a227 0%, #e5c76b 100%)',
              color: '#1a1428',
              border: '2px solid #a67c00',
              borderRadius: 10,
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(201,162,39,0.4)',
            }}
          >
            Vote for Your Favorite Contestant →
          </button>
        </div>
      ) : (
        <div style={box}>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            {leaderboard.map((r, i) => (
              <li key={r.contestantId} style={{ padding: '8px 0', borderBottom: i < leaderboard.length - 1 ? '1px solid rgba(255,255,255,0.15)' : 'none' }}>
                <strong>#{i + 1}</strong>{' '}
                <button
                  type="button"
                  onClick={() => navigate(`/user/event/${eventId}/contestant/${r.contestantId}`)}
                  style={{ background: 'none', border: 'none', color: '#e5c76b', cursor: 'pointer', padding: 0, fontWeight: 'inherit', textDecoration: 'underline', fontSize: 'inherit' }}
                >
                  {r.name}
                  {r.number ? ` (#${r.number})` : ''}
                </button>
                {' '}— <strong>{r.voteCount}</strong> votes
              </li>
            ))}
          </ol>
        </div>
      )}

      <h2 style={{ marginBottom: 16, fontSize: 20, color: '#fff', marginTop: 32 }}>Social feed</h2>
      {posts.length === 0 ? (
        <div style={box}>
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No posts yet. Check back later for updates from the director.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {posts.map((post) => (
            <div key={post.id} style={box}>
              {post.photoUrl && (
                <div style={{ marginBottom: 16 }}>
                  <img
                    src={post.photoUrl}
                    alt=""
                    style={{ maxWidth: '100%', borderRadius: 8, maxHeight: 400, objectFit: 'contain' }}
                  />
                </div>
              )}
              <p style={{ margin: '0 0 12px 0', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{post.text}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
                  @{post.authorUsername || 'Director'} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}
                </span>
                <ReportButton itemType="post" itemId={post.id} eventId={eventId} itemLabel={post.text?.slice(0, 50)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
