import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { signOut } from 'firebase/auth'
import { useToast } from '../context/ToastContext'
import SkeletonLoader from '../components/SkeletonLoader'
import { cardGlass } from '../theme'

const DEFAULT_VOTES_PER_USER = 5

export default function UserEventScore() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [myVotes, setMyVotes] = useState({}) // { contestantId: count }
  const [eventCredits, setEventCredits] = useState(0)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const userId = auth.currentUser?.uid
  const { showToast } = useToast()
  const votesPerUser = event?.votesPerUser ?? DEFAULT_VOTES_PER_USER
  const totalAvailable = votesPerUser + eventCredits
  const totalUsed = Object.values(myVotes).reduce((s, n) => s + (n || 0), 0)
  const votesRemaining = Math.max(0, totalAvailable - totalUsed)

  useEffect(() => {
    if (!eventId || !userId) return
    async function load() {
      try {
        const eventSnap = await getDoc(doc(db, 'events', eventId))
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })

        const contestantsSnap = await getDocs(collection(db, 'events', eventId, 'contestants'))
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

        const eventData = eventSnap.data()
        const [voteSnap, creditsSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId, 'userVotes', userId)),
          eventData.votingEnabled
            ? getDoc(doc(db, 'users', userId, 'eventCredits', eventId))
            : Promise.resolve({ exists: () => false }),
        ])
        if (voteSnap.exists()) {
          setMyVotes(voteSnap.data().contestantVotes || {})
        } else {
          setMyVotes({})
        }
        const hasCreditsDoc = creditsSnap && (typeof creditsSnap.exists === 'function' ? creditsSnap.exists() : creditsSnap.exists)
        const creditsData = hasCreditsDoc && creditsSnap.data ? creditsSnap.data() : null
        setEventCredits(eventData.votingEnabled && creditsData ? (creditsData.credits ?? 0) : 0)
      } catch (e) {
        setMessage(e.message || 'Could not load.')
      }
      setLoading(false)
    }
    load()
  }, [eventId, userId])

  function addVote(contestantId) {
    if (votesRemaining <= 0) return
    const current = myVotes[contestantId] || 0
    setMyVotes((prev) => ({ ...prev, [contestantId]: current + 1 }))
  }

  function removeVote(contestantId) {
    const current = myVotes[contestantId] || 0
    if (current <= 0) return
    setMyVotes((prev) => {
      const next = { ...prev }
      if (next[contestantId] <= 1) delete next[contestantId]
      else next[contestantId] = next[contestantId] - 1
      return next
    })
  }

  function setVoteCount(contestantId, value) {
    const num = parseInt(String(value).replace(/\D/g, ''), 10)
    if (Number.isNaN(num) || num < 0) {
      setMyVotes((prev) => {
        const next = { ...prev }
        delete next[contestantId]
        return next
      })
      return
    }
    const otherTotal = Object.entries(myVotes).reduce(
      (s, [id, n]) => (id === contestantId ? s : s + (n || 0)),
      0
    )
    const maxForThis = Math.max(0, totalAvailable - otherTotal)
    const clamped = Math.min(num, maxForThis)
    setMyVotes((prev) => {
      const next = { ...prev }
      if (clamped <= 0) delete next[contestantId]
      else next[contestantId] = clamped
      return next
    })
  }

  async function saveVotes() {
    setSaving(true)
    setMessage('')
    try {
      const total = Object.values(myVotes).reduce((s, n) => s + (n || 0), 0)
      if (total > totalAvailable) {
        setMessage(`You can only cast up to ${totalAvailable} votes.`)
        setSaving(false)
        return
      }
      const saveUserVotes = httpsCallable(functions, 'saveUserVotes')
      const { data } = await saveUserVotes({
        eventId,
        contestantVotes: myVotes,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      })
      if (data?.eventCredits !== undefined) setEventCredits(data.eventCredits)
      showToast('Votes saved! Your votes contribute to the audience leaderboard.')
    } catch (err) {
      setMessage(err.message || 'Could not save votes.')
    }
    setSaving(false)
  }

  const saveBtnStyle = { padding: '10px 20px', background: '#e5c76b', color: '#000', border: '2px solid #a67c00', borderRadius: 8, cursor: 'pointer', fontSize: 16, fontWeight: 600 }
  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }

  if (loading) return (
    <div style={{ padding: 24, maxWidth: 560, margin: '0 auto', color: '#fff' }}>
      <div style={{ ...cardGlass, padding: 20, marginBottom: 24, borderRadius: 20 }}>
        <SkeletonLoader variant="list" lines={3} />
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="ch-skeleton" style={{ height: 60, borderRadius: 12 }} />)}
        </div>
      </div>
    </div>
  )
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (!event.votingEnabled) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
        <button onClick={() => navigate(`/user/event/${eventId}`)} style={{ padding: '10px 20px', background: '#e5c76b', color: '#000', border: '2px solid #a67c00', borderRadius: 8, cursor: 'pointer', fontSize: 16, fontWeight: 600, marginBottom: 24 }}>
          ← Back to Event
        </button>
        <h1 style={{ marginBottom: 16 }}>Voting not enabled</h1>
        <p>The director has not enabled audience voting for this event.</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 560, margin: '0 auto' }}>
      <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
        <button onClick={() => navigate(`/user/event/${eventId}`)} style={saveBtnStyle}>
          ← Back to Event
        </button>
        <button onClick={() => signOut(auth)} style={saveBtnStyle}>Sign Out</button>
      </div>

      <h1 style={{ textAlign: 'center', marginBottom: 8, color: '#fff', fontFamily: 'Impact, "Arial Black", sans-serif', WebkitTextStroke: '0.5px #c9a227', textShadow: '0 0 2px #000, 2px 2px 6px rgba(0,0,0,0.6)' }}>{event.name}</h1>
      <h2 style={{ textAlign: 'center', fontSize: 20, color: '#fff', marginBottom: 16 }}>Vote</h2>
      <p style={{ textAlign: 'center', color: '#fff', marginBottom: 24 }}>
        Vote for your favorite contestants. {votesPerUser} FREE votes per event. Buy credits for this event to vote more. Audience voting is independent of official judging — directors see separate judge results.
      </p>

      <div style={{ ...cardGlass, padding: 16, marginBottom: 24, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 16, color: '#fff' }}>
          <strong>Votes remaining:</strong> {votesRemaining} of {totalAvailable}
          {eventCredits > 0 && <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginLeft: 8 }}>({eventCredits} purchased)</span>}
        </p>
        <button
          type="button"
          onClick={() => navigate(`/user/event/${eventId}/buy-credits`)}
          style={{
            padding: '10px 20px',
            backgroundImage: 'url(/card-social-glitter.png)',
            backgroundColor: '#c0c0c0',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: '#1a1428',
            border: '2px solid #a67c00',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          Buy Credits
        </button>
      </div>

      {message && (
        <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 24 }}>{message}</p>
      )}

      {contestants.length === 0 ? (
        <p style={{ color: '#fff', textAlign: 'center' }}>No contestants yet.</p>
      ) : (
        <>
          <button
            type="button"
            onClick={saveVotes}
            disabled={saving}
            style={{
              padding: '10px 20px',
              width: '100%',
              marginBottom: 24,
              background: '#e5c76b',
              color: '#000',
              border: '2px solid #a67c00',
              borderRadius: 8,
              cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {saving ? 'Saving…' : 'Save Votes'}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 24, marginBottom: 24, justifyContent: 'center' }}>
            {contestants.map((c) => {
              const count = myVotes[c.id] || 0
              const firstName = (c.name || '').trim().split(/\s+/)[0] || '?'
              return (
                <div
                  key={c.id}
                  style={{
                    ...cardGlass,
                    borderRadius: 16,
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/user/event/${eventId}/contestant/${c.id}`)}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
                    title="View profile"
                  >
                    <div style={{ position: 'relative' }}>
                      {c.photoUrl ? (
                        <img src={c.photoUrl} alt="" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '3px solid rgba(201,162,39,0.4)' }} />
                      ) : (
                        <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid rgba(201,162,39,0.4)' }}>
                          <span style={{ fontSize: 28, color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>{(c.name || '?')[0]}</span>
                        </div>
                      )}
                    </div>
                    {!c.photoUrl && (
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#fff', textAlign: 'center' }}>{firstName}</span>
                    )}
                    {c.photoUrl && (
                      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', textAlign: 'center' }}>{c.number != null && c.number !== '' ? `#${c.number}` : c.name}</span>
                    )}
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => removeVote(c.id)}
                      disabled={count <= 0 || saving}
                      style={{ ...btnSecondary, padding: '6px 10px', minWidth: 32 }}
                      aria-label="Remove vote"
                    >
                      −
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={count}
                      onChange={(e) => setVoteCount(c.id, e.target.value)}
                      disabled={saving}
                      style={{
                        width: 40,
                        padding: '6px 4px',
                        fontSize: 16,
                        fontWeight: 600,
                        color: '#fff',
                        background: 'rgba(255,255,255,0.15)',
                        border: '1px solid rgba(255,255,255,0.4)',
                        borderRadius: 8,
                        textAlign: 'center',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => addVote(c.id)}
                      disabled={votesRemaining <= 0 || saving}
                      style={{ ...btnSecondary, padding: '6px 10px', minWidth: 32 }}
                      aria-label="Add vote"
                    >
                      +
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={saveVotes}
            disabled={saving}
            style={{
              padding: '10px 20px',
              width: '100%',
              background: '#e5c76b',
              color: '#000',
              border: '2px solid #a67c00',
              borderRadius: 8,
              cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {saving ? 'Saving…' : 'Save Votes'}
          </button>
        </>
      )}
    </div>
  )
}
