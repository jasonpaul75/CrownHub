import { useContext, useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { EventDetailContext } from '../EventDetailContext'
import {
  doc, getDoc, collection, addDoc, getDocs, deleteDoc,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { useToast } from '../context/ToastContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import SkeletonLoader from '../components/SkeletonLoader'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { cardGlass, gold, goldLight, goldDark, fontSerif } from '../theme'

export default function EventSocial() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [posts, setPosts] = useState([])
  const [directorUsername, setDirectorUsername] = useState(null)
  const [directorPhotoUrl, setDirectorPhotoUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [postForm, setPostForm] = useState({ text: '', photoUrl: '', photoFile: null })
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [posting, setPosting] = useState(false)
  const [message, setMessage] = useState('')
  const [postToRemove, setPostToRemove] = useState(null)
  const fileInputRef = useRef(null)
  const { showToast } = useToast()
  const ctx = useContext(EventDetailContext)
  const setDirty = ctx?.setDirty
  useEffect(() => {
    const hasPost = (postForm?.text || '').trim().length > 0
    setDirty?.(hasPost)
  }, [postForm?.text, setDirty])

  const load = useCallback(async () => {
    if (!eventId) return
    setLoadError('')
    try {
      const eventSnap = await getDoc(doc(db, 'events', eventId))
      if (!eventSnap.exists()) {
        setEvent(null)
        setLoading(false)
        return
      }
      setEvent({ id: eventSnap.id, ...eventSnap.data() })

      const directorId = eventSnap.data().directorId
      if (directorId) {
        const directorSnap = await getDoc(doc(db, 'users', directorId))
        const data = directorSnap.exists() ? directorSnap.data() : {}
        setDirectorUsername(data.username || null)
        setDirectorPhotoUrl(data.photoUrl || null)
      }

      const postsSnap = await getDocs(collection(db, 'events', eventId, 'posts'))
      const list = postsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPosts(list)
    } catch (e) {
      setLoadError(e.message || 'Could not load.')
    }
    setLoading(false)
  }, [eventId])
  useEffect(() => { load() }, [load])

  async function uploadPhoto(file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `events/${eventId}/social/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    const storageRef = ref(storage, path)
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 25000))
    await Promise.race([uploadBytes(storageRef, file), timeout])
    return getDownloadURL(storageRef)
  }

  async function handlePost(e) {
    e.preventDefault()
    setMessage('')
    const text = (postForm.text || '').trim()
    if (!text) {
      setMessage('Enter some text for your post.')
      return
    }
    if (auth.currentUser?.uid !== event?.directorId) {
      setMessage('You do not have permission to post.')
      return
    }
    if (!directorUsername) {
      setMessage('Complete your profile (username required) to post. Go to complete-profile if prompted.')
      return
    }
    setPosting(true)
    try {
      let photoUrl = (postForm.photoUrl || '').trim() || null
      if (!photoUrl && postForm.photoFile) {
        try {
          photoUrl = await uploadPhoto(postForm.photoFile)
        } catch (upErr) {
          setMessage(upErr.message || 'Photo upload failed. Use Photo URL instead.')
          setPosting(false)
          return
        }
      }
      await addDoc(collection(db, 'events', eventId, 'posts'), {
        text,
        photoUrl,
        directorId: auth.currentUser?.uid,
        authorUsername: directorUsername,
        createdAt: new Date().toISOString(),
      })
      setPostForm({ text: '', photoUrl: '', photoFile: null })
      const postsSnap = await getDocs(collection(db, 'events', eventId, 'posts'))
      const list = postsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPosts(list)
      setShowCreatePost(false)
      showToast('Post published! Users will see it when the user portal is generated.')
    } catch (err) {
      setMessage(err.message || 'Could not post.')
    }
    setPosting(false)
  }

  async function removePost(postId) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'posts', postId))
      setPosts((prev) => prev.filter((p) => p.id !== postId))
      showToast('Post removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove post.')
    } finally {
      setPostToRemove(null)
    }
  }

  function handleMediaChange(e) {
    const f = e.target.files?.[0]
    if (f) setPostForm((prev) => ({ ...prev, photoFile: f }))
    e.target.value = ''
  }

  const cardStyle = {
    padding: 0,
    marginBottom: 20,
    overflow: 'hidden',
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }
  const topBtnStyle = {
    padding: '8px 12px',
    background: goldLight,
    color: '#1a1428',
    border: `2px solid ${goldDark}`,
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 500,
    width: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  }

  if (loadError && !event) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
        <p style={{ margin: '0 0 16px', color: 'rgba(255,180,180,0.95)' }}>{loadError}</p>
        <button onClick={() => { setLoading(true); load(); }} style={{ padding: '10px 24px', background: 'var(--ch-gold)', color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Retry</button>
      </div>
    )
  }
  if (loadError && !event) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
        <p style={{ margin: '0 0 16px', color: 'rgba(255,200,200,0.95)' }}>{loadError}</p>
        <button onClick={() => { setLoading(true); load(); }} style={{ padding: '10px 24px', background: goldLight, color: '#1a1428', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}>
          Retry
        </button>
      </div>
    )
  }
  if (loadError && !event) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
        <p style={{ margin: '0 0 16px', color: 'rgba(255,200,200,0.95)' }}>{loadError}</p>
        <button onClick={() => { setLoading(true); load(); }} style={{ padding: '10px 24px', background: goldLight, color: '#1a1428', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}>
          Retry
        </button>
      </div>
    )
  }
  if (loading) return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: 32 }}>
        <div style={{ flex: '0 0 220px' }}>
          <div style={{ ...cardStyle, padding: 24, borderRadius: 20 }}>
            <div className="ch-skeleton" style={{ width: 80, height: 80, borderRadius: '50%', margin: '0 auto 16px' }} />
            <SkeletonLoader variant="list" lines={2} />
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ ...cardStyle, padding: 24, borderRadius: 20 }}>
            <SkeletonLoader variant="list" lines={4} />
            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1, 2, 3].map((i) => <div key={i} className="ch-skeleton" style={{ height: 100, borderRadius: 12 }} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>

  const isOwner = auth.currentUser?.uid === event.directorId
  if (!isOwner) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>

  if (!hasEventAccess) return <DirectorUpgradePrompt />

  return (
    <div style={{ width: '100%', maxWidth: 1100, margin: '0 auto', padding: '0 24px', paddingRight: 'calc(24px + max(12px, env(safe-area-inset-right)) + 16px)' }}>
      <div style={{ display: 'flex', gap: 32 }}>
        {/* Left: Event sidebar - matches UserProfile avatar box */}
        <div
          style={{
            flex: '0 0 220px',
            position: 'sticky',
            top: 'calc(60px + env(safe-area-inset-top) + 8px)',
            alignSelf: 'flex-start',
            zIndex: 99,
          }}
        >
          <div
            style={{
              padding: 24,
              marginBottom: 8,
              ...cardGlass,
              borderRadius: 20,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              {/* Event logo/avatar area */}
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: '3px solid rgba(201,162,39,0.4)',
                    flexShrink: 0,
                    background: 'rgba(255,255,255,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {event.scheduleLogoUrl ? (
                    <img src={event.scheduleLogoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: '#6b6b6b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: 'rgba(255,255,255,0.9)' }}>
                      {(event.name || 'E')[0].toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <h1 style={{ margin: '0 0 8px 0', fontSize: 24, color: '#fff', overflowWrap: 'break-word', wordBreak: 'break-word' }}>{event.name}</h1>
              {(event.date || event.location) && (
                <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  {[event.date, event.location].filter(Boolean).join(' · ')}
                </p>
              )}
              <p style={{ margin: '12px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                Social feed — Post updates visible to attendees.
              </p>

              {/* Create a Post button */}
              <button
                type="button"
                onClick={() => setShowCreatePost((s) => !s)}
                style={{ width: '100%', marginTop: 16, ...topBtnStyle }}
              >
                Create a Post
              </button>

              {/* Sidebar buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, width: '100%' }}>
                <button type="button" onClick={() => navigate(`/director/event/${eventId}/messages`)} style={topBtnStyle}>
                  Open Messaging
                </button>
                <button onClick={() => navigate(`/director/event/${eventId}`)} style={topBtnStyle}>
                  ← Back to event
                </button>
                <button onClick={() => navigate('/director')} style={topBtnStyle}>
                  Back to events
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Feed - matches UserProfile posts layout */}
        <div style={{ flex: 1, minWidth: 0, padding: '0 72px 24px', maxWidth: 560, margin: '0 auto' }}>
          {message && (
            <p
              style={{
                padding: 12,
                marginBottom: 24,
                borderRadius: 10,
                background: message.includes('Could not') || message.includes('failed') ? 'rgba(255,150,150,0.2)' : 'rgba(150,255,150,0.2)',
                color: message.includes('Could not') || message.includes('failed') ? '#ff9c9c' : '#90EE90',
                fontSize: 14,
              }}
            >
              {message}
            </p>
          )}

          {/* Create Post form - matches UserProfile create post */}
          {showCreatePost && (
            <div style={{ ...cardStyle, padding: 20, marginBottom: 24 }}>
              <h3 style={{ margin: '0 0 16px 0', color: gold, fontFamily: fontSerif, fontSize: 18 }}>Create a Post</h3>
              <form onSubmit={handlePost}>
                <textarea
                  value={postForm.text}
                  onChange={(e) => setPostForm((f) => ({ ...f, text: e.target.value }))}
                  placeholder="What's on your mind? Share an update with attendees…"
                  rows={3}
                  style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical', minHeight: 80 }}
                />
                <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Photo URL (optional)"
                    value={postForm.photoUrl}
                    onChange={(e) => setPostForm((f) => ({ ...f, photoUrl: e.target.value }))}
                    style={{ flex: 1, minWidth: 160, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 14 }}
                  />
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleMediaChange} style={{ display: 'none' }} />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                    {postForm.photoFile ? 'Photo selected ✓' : 'Upload photo'}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={posting}
                  style={{ marginTop: 16, padding: '10px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: posting ? 'not-allowed' : 'pointer', opacity: posting ? 0.7 : 1 }}
                >
                  {posting ? 'Publishing…' : 'Post'}
                </button>
              </form>
            </div>
          )}

          {/* Posts feed - matches UserProfile post cards */}
          {posts.length === 0 ? (
            <div style={{ ...cardStyle, padding: 24 }}>
              <EmptyState
                title="No posts yet"
                message="Create one above to share updates with attendees."
                icon="post"
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {posts.map((post) => (
                <div key={post.id} style={cardStyle}>
                  {/* Author header - matches UserProfile post header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', border: `2px solid ${gold}`, overflow: 'hidden', flexShrink: 0, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {directorPhotoUrl ? (
                        <img src={directorPhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'rgba(255,255,255,0.7)' }}><circle cx="12" cy="8" r="3" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></svg>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 600, color: gold }}>@{post.authorUsername || 'Director'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPostToRemove(post)}
                      style={{ padding: '6px 12px', background: 'rgba(200,80,80,0.4)', color: '#ff9c9c', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}
                    >
                      Remove
                    </button>
                  </div>
                  <div style={{ padding: '12px 16px 16px' }}>
                    {post.text && <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, color: 'rgba(255,255,255,0.98)', whiteSpace: 'pre-wrap' }}>{post.text}</p>}
                    {post.photoUrl && (
                      <div style={{ marginBottom: 12 }}>
                        <img
                          src={post.photoUrl}
                          alt=""
                          style={{ width: '100%', maxHeight: 400, objectFit: 'contain', borderRadius: 12, display: 'block' }}
                        />
                      </div>
                    )}
                    {post.createdAt && (
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                        {new Date(post.createdAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!postToRemove}
        title="Remove post?"
        message="This post will be permanently removed."
        confirmLabel="Remove"
        onConfirm={() => postToRemove && removePost(postToRemove.id)}
        onCancel={() => setPostToRemove(null)}
      />
    </div>
  )
}
