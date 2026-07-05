import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { cardGlass } from '../theme'

/**
 * Public contestant profile for an event.
 * Displays photo, name, number, bio, video embed.
 * Route: /user/event/:eventId/contestant/:contestantId
 */
export default function ContestantProfile() {
  const { eventId, contestantId } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [contestant, setContestant] = useState(null)
  const [division, setDivision] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId || !contestantId) return
    async function load() {
      try {
        const [eventSnap, contestantSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDoc(doc(db, 'events', eventId, 'contestants', contestantId)),
        ])
        if (!eventSnap.exists() || !contestantSnap.exists()) {
          setEvent(null)
          setContestant(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })
        const c = { id: contestantSnap.id, ...contestantSnap.data() }
        setContestant(c)
        if (c.divisionId) {
          const divSnap = await getDoc(doc(db, 'events', eventId, 'divisions', c.divisionId))
          setDivision(divSnap.exists() ? divSnap.data() : null)
        }
      } catch (e) {
        console.error(e)
        setContestant(null)
      }
      setLoading(false)
    }
    load()
  }, [eventId, contestantId])

  const btnStyle = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!event || !contestant) return (
    <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
      <p>Contestant not found.</p>
      <button onClick={() => navigate(`/user/event/${eventId}`)} style={{ ...btnStyle, marginTop: 16 }}>← Back to event</button>
    </div>
  )

  const videoUrl = (contestant.videoUrl || '').trim()
  const isYoutube = /youtube\.com|youtu\.be/i.test(videoUrl)
  const isVimeo = /vimeo\.com/i.test(videoUrl)

  return (
    <div style={{ padding: 24, maxWidth: 560, margin: '0 auto', color: '#fff' }}>
      <button onClick={() => navigate(`/user/event/${eventId}`)} style={{ ...btnStyle, marginBottom: 24 }}>← Back to event</button>

      <div style={{ ...cardGlass, padding: 32, borderRadius: 20, textAlign: 'center', marginBottom: 24 }}>
        {contestant.photoUrl ? (
          <img
            src={contestant.photoUrl}
            alt={contestant.name || 'Contestant'}
            style={{ width: 160, height: 160, borderRadius: '50%', objectFit: 'cover', border: '4px solid rgba(201,162,39,0.5)', marginBottom: 16 }}
          />
        ) : (
          <div style={{ width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '4px solid rgba(201,162,39,0.3)', fontSize: 48, fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>
            {(contestant.name || '?')[0]}
          </div>
        )}
        <h1 style={{ margin: '0 0 4px 0', fontSize: 28, color: '#fff' }}>{contestant.name || 'Contestant'}</h1>
        {(contestant.number != null && contestant.number !== '') && (
          <p style={{ margin: '0 0 12px 0', fontSize: 18, color: 'rgba(255,255,255,0.9)' }}>#{contestant.number}</p>
        )}
        {division && (
          <p style={{ margin: '0 0 16px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>{division.name}</p>
        )}
        {contestant.bio && (
          <p style={{ margin: '0 0 0', whiteSpace: 'pre-wrap', textAlign: 'left', lineHeight: 1.6, color: 'rgba(255,255,255,0.95)' }}>{contestant.bio}</p>
        )}
      </div>

      {videoUrl && (
        <div style={{ ...cardGlass, padding: 20, borderRadius: 16, marginBottom: 24 }}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Video</h2>
          <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: 12, background: '#000' }}>
            {isYoutube ? (
              <iframe
                src={videoUrl.replace(/youtube\.com\/watch\?v=/, 'youtube.com/embed/').replace(/youtu\.be\//, 'youtube.com/embed/')}
                title="Contestant video"
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : isVimeo ? (
              <iframe
                src={videoUrl.replace(/vimeo\.com\/(\d+)/, 'player.vimeo.com/video/$1')}
                title="Contestant video"
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                allow="fullscreen; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <a href={videoUrl} target="_blank" rel="noopener noreferrer" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', color: '#e5c76b', textDecoration: 'underline' }}>Watch video</a>
            )}
          </div>
        </div>
      )}

      {event?.votingEnabled && (
        <button
          onClick={() => navigate(`/user/event/${eventId}/score`)}
          style={{
            padding: '14px 28px',
            background: 'linear-gradient(135deg, #c9a227 0%, #e5c76b 100%)',
            color: '#1a1428',
            border: '2px solid #a67c00',
            borderRadius: 12,
            cursor: 'pointer',
            fontSize: 16,
            fontWeight: 600,
            width: '100%',
          }}
        >
          Vote for {contestant.name?.split(/\s+/)[0] || 'Contestant'} →
        </button>
      )}
    </div>
  )
}
