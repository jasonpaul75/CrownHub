import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  doc, getDoc, collection, addDoc, getDocs, deleteDoc, onSnapshot, query, where, collectionGroup,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage } from '../firebase'
import { useToast } from '../context/ToastContext'
import SkeletonLoader from '../components/SkeletonLoader'
import ConfirmDialog from '../components/ConfirmDialog'
import { cardGlass, gold, goldLight, goldDark, fontSerif } from '../theme'

function MyEventsTab({ directorId, navigate, cardStyle }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!directorId) return
    getDocs(query(collection(db, 'events'), where('directorId', '==', directorId)))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(list)
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }, [directorId])
  if (loading) return (
    <div style={{ padding: 24 }}>
      <div style={{ ...cardStyle, padding: 20, borderRadius: 16 }}>
        <SkeletonLoader variant="list" lines={3} />
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="ch-skeleton" style={{ height: 56, borderRadius: 12 }} />)}
        </div>
      </div>
    </div>
  )
  if (events.length === 0) return <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No events yet.</p>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {events.map((ev) => (
        <button
          key={ev.id}
          type="button"
          onClick={() => navigate(`/director/event/${ev.id}`)}
          style={{ ...cardStyle, padding: 16, textAlign: 'left', cursor: 'pointer', border: 'none' }}
        >
          <strong style={{ color: '#fff' }}>{ev.name || 'Event'}</strong>
          {ev.date && <span style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>{ev.date}</span>}
          <span style={{ display: 'inline-block', marginTop: 8, fontSize: 12, color: gold }}>View event social →</span>
        </button>
      ))}
    </div>
  )
}

export default function DirectorProfile() {
  const { directorId } = useParams()
  const navigate = useNavigate()
  const currentUserId = auth.currentUser?.uid
  const isOwner = currentUserId === directorId

  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('posts')
  const [loading, setLoading] = useState(true)
  const [postForm, setPostForm] = useState({ text: '', photoUrl: '', photoFile: null })
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [posting, setPosting] = useState(false)
  const [message, setMessage] = useState('')
  const [followersCount, setFollowersCount] = useState(0)
  const [postToRemove, setPostToRemove] = useState(null)
  const fileInputRef = useRef(null)
  const { showToast } = useToast()

  useEffect(() => {
    if (!directorId) return
    async function load() {
      try {
        const userSnap = await getDoc(doc(db, 'users', directorId))
        if (!userSnap.exists()) {
          setProfile(null)
          setLoading(false)
          return
        }
        const pData = { id: userSnap.id, ...userSnap.data() }
        if (pData.directorAccess !== 'paid' && pData.directorAccess !== 'free') {
          setProfile({ ...pData, _notSubscriber: true })
          setLoading(false)
          return
        }
        setProfile(pData)
        setFollowersCount((pData.followerIds || []).length)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [directorId])

  useEffect(() => {
    if (!directorId) return
    const userPosts = []
    const eventPosts = []
    const merge = async () => {
      const list = []
      userPosts.forEach((d) => {
        const data = d.data()
        list.push({ id: d.id, eventId: null, authorId: data.authorId || directorId, isUserPost: true, ...data, _ref: d.ref })
      })
      eventPosts.forEach((d) => {
        const data = d.data()
        const eventId = d.ref.parent?.parent?.id
        list.push({ id: d.id, eventId: eventId || null, authorId: data.directorId || directorId, isUserPost: false, ...data, _ref: d.ref })
      })
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPosts(list)
      setPostsLoading(false)
    }
    setPostsLoading(true)
    const unsubUser = onSnapshot(collection(db, 'users', directorId, 'posts'), (snap) => {
      userPosts.length = 0
      snap.docs.forEach((d) => userPosts.push(d))
      merge()
    }, (err) => { console.error(err); setPostsLoading(false) })
    const unsubEvents = onSnapshot(
      query(collectionGroup(db, 'posts'), where('directorId', '==', directorId)),
      (snap) => {
        eventPosts.length = 0
        snap.docs.forEach((d) => eventPosts.push(d))
        merge()
      },
      (err) => { console.error(err); setPostsLoading(false) }
    )
    return () => { unsubUser(); unsubEvents() }
  }, [directorId])

  async function uploadPhoto(file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `users/${directorId}/posts/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    const storageRef = ref(storage, path)
    await uploadBytes(storageRef, file)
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
    if (!isOwner || !profile?.username) {
      setMessage('You do not have permission to post.')
      return
    }
    setPosting(true)
    try {
      let photoUrl = (postForm.photoUrl || '').trim() || null
      if (!photoUrl && postForm.photoFile) {
        try {
          photoUrl = await uploadPhoto(postForm.photoFile)
        } catch (upErr) {
          setMessage(upErr.message || 'Photo upload failed.')
          setPosting(false)
          return
        }
      }
      await addDoc(collection(db, 'users', directorId, 'posts'), {
        text,
        photoUrl,
        mediaUrls: photoUrl ? [photoUrl] : [],
        authorId: directorId,
        authorUsername: profile.username,
        authorPhotoUrl: profile.photoUrl || null,
        visibility: 'public',
        createdAt: new Date().toISOString(),
      })
      setPostForm({ text: '', photoUrl: '', photoFile: null })
      setShowCreatePost(false)
      showToast('Post published!')
    } catch (err) {
      setMessage(err.message || 'Could not post.')
    }
    setPosting(false)
  }

  async function removePost(post) {
    if (!isOwner) return
    const postRef = post._ref ?? (post.isUserPost
      ? doc(db, 'users', directorId, 'posts', post.id)
      : post.eventId
        ? doc(db, 'events', post.eventId, 'posts', post.id)
        : null)
    if (!postRef) return
    try {
      await deleteDoc(postRef)
      setPosts((prev) => prev.filter((p) => {
        const pRef = p._ref ?? (p.isUserPost ? doc(db, 'users', directorId, 'posts', p.id) : p.eventId ? doc(db, 'events', p.eventId, 'posts', p.id) : null)
        return pRef?.path !== postRef?.path
      }))
      showToast('Post removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove.')
    } finally {
      setPostToRemove(null)
    }
  }

  function requestRemovePost(post) {
    setPostToRemove(post)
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

  if (loading) return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ ...cardStyle, padding: 24, marginBottom: 24, borderRadius: 20 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 24 }}>
          <div className="ch-skeleton" style={{ width: 80, height: 80, borderRadius: '50%' }} />
          <div style={{ flex: 1 }}>
            <SkeletonLoader variant="list" lines={2} />
          </div>
        </div>
        <SkeletonLoader variant="list" lines={4} />
      </div>
    </div>
  )
  if (!profile) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Profile not found.</div>

  if (profile._notSubscriber) {
    return (
      <div style={{ maxWidth: 500, margin: '0 auto', padding: 24, ...cardGlass, borderRadius: 20 }}>
        <h2 style={{ margin: '0 0 16px', fontSize: 22, color: gold }}>Director profile unavailable</h2>
        <p style={{ margin: '0 0 20px', color: 'rgba(255,255,255,0.9)' }}>
          Director profiles are available only for monthly subscribers. Pay-per-event directors can upgrade to monthly to get a persistent profile that stays active as long as they subscribe.
        </p>
        <button onClick={() => navigate('/director')} style={topBtnStyle}>← Back to dashboard</button>
      </div>
    )
  }

  return (
    <div style={{ width: '100%', maxWidth: 1100, margin: '0 auto', padding: '0 24px', paddingRight: 'calc(24px + max(12px, env(safe-area-inset-right)) + 16px)' }}>
      <div style={{ display: 'flex', gap: 32 }}>
        {/* Left: Sidebar - matches UserProfile / EventSocial */}
        <div
          style={{
            flex: '0 0 220px',
            position: 'sticky',
            top: 'calc(60px + env(safe-area-inset-top) + 8px)',
            alignSelf: 'flex-start',
            zIndex: 99,
          }}
        >
          <div style={{ padding: 24, marginBottom: 8, ...cardGlass, borderRadius: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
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
                  }}
                >
                  {profile.photoUrl ? (
                    <img src={profile.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: '#6b6b6b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: 'rgba(255,255,255,0.9)' }}>
                      {(profile.username || '?')[0].toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <h1 style={{ margin: '0 0 4px', fontSize: 24, color: '#fff' }}>{`@${profile.username}`}</h1>
              <span style={{ display: 'inline-block', marginBottom: 8, padding: '2px 8px', background: 'rgba(201,162,39,0.25)', color: gold, borderRadius: 6, fontSize: 12 }}>Director</span>
              {[profile.firstName, profile.lastName].filter(Boolean).join(' ') && (
                <p style={{ margin: 0, fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>{[profile.firstName, profile.lastName].filter(Boolean).join(' ')}</p>
              )}

              <div style={{ display: 'flex', alignItems: 'center', width: '100%', marginTop: 16, padding: '12px 16px', background: 'rgba(255,255,255,0.08)', borderRadius: 14, border: '1px solid rgba(255,255,255,0.15)' }}>
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>
                  Followers: <strong style={{ color: '#fff' }}>{followersCount.toLocaleString()}</strong>
                </span>
              </div>

              {isOwner && activeTab === 'posts' && (
                <button type="button" onClick={() => setShowCreatePost((s) => !s)} style={{ width: '100%', marginTop: 12, ...topBtnStyle }}>
                  Create a Post
                </button>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, width: '100%' }}>
                <button type="button" onClick={() => navigate('/director/messages')} style={topBtnStyle}>Open Messaging</button>
                <button onClick={() => navigate('/director')} style={topBtnStyle}>← Back to dashboard</button>
                <button type="button" onClick={() => setActiveTab('posts')} style={topBtnStyle}>Posts</button>
                <button type="button" onClick={() => setActiveTab('events')} style={topBtnStyle}>My Events</button>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Feed */}
        <div style={{ flex: 1, minWidth: 0, padding: '0 72px 24px', maxWidth: 560, margin: '0 auto' }}>
          {message && (
            <p style={{ padding: 12, marginBottom: 24, borderRadius: 10, background: message.includes('Could not') ? 'rgba(255,150,150,0.2)' : 'rgba(150,255,150,0.2)', color: message.includes('Could not') ? '#ff9c9c' : '#90EE90', fontSize: 14 }}>{message}</p>
          )}

          {activeTab === 'events' && <MyEventsTab directorId={directorId} navigate={navigate} cardStyle={cardStyle} />}

          {activeTab === 'posts' && (
            <>
              {isOwner && showCreatePost && (
                <div style={{ ...cardStyle, padding: 20, marginBottom: 24 }}>
                  <h3 style={{ margin: '0 0 16px', color: gold, fontFamily: fontSerif, fontSize: 18 }}>Create a Post</h3>
                  <form onSubmit={handlePost}>
                    <textarea
                      value={postForm.text}
                      onChange={(e) => setPostForm((f) => ({ ...f, text: e.target.value }))}
                      placeholder="What's on your mind? Share updates with your community…"
                      rows={3}
                      style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical', minHeight: 80 }}
                    />
                    <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <input type="text" placeholder="Photo URL (optional)" value={postForm.photoUrl} onChange={(e) => setPostForm((f) => ({ ...f, photoUrl: e.target.value }))}
                        style={{ flex: 1, minWidth: 160, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 14 }} />
                      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleMediaChange} style={{ display: 'none' }} />
                      <button type="button" onClick={() => fileInputRef.current?.click()} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13 }}>Upload photo</button>
                    </div>
                    <button type="submit" disabled={posting} style={{ marginTop: 16, padding: '10px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: posting ? 'not-allowed' : 'pointer', opacity: posting ? 0.7 : 1 }}>{posting ? 'Publishing…' : 'Post'}</button>
                  </form>
                </div>
              )}

              {postsLoading ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.8)' }}>Loading posts…</div>
              ) : posts.length === 0 ? (
                <div style={{ ...cardStyle, padding: 24 }}>
                  <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>{isOwner ? 'No posts yet. Create one above.' : 'No posts yet.'}</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {posts.map((post) => (
                    <div key={`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`} style={cardStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ width: 44, height: 44, borderRadius: '50%', border: `2px solid ${gold}`, overflow: 'hidden', flexShrink: 0, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {post.authorPhotoUrl ? <img src={post.authorPhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (
                            <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.7)' }}>{(post.authorUsername || '?')[0].toUpperCase()}</span>
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 600, color: gold }}>@{post.authorUsername || 'Director'}</span>
                          {post.eventId && <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginLeft: 8 }}>· Event post</span>}
                        </div>
                        {isOwner && (
                          <button type="button" onClick={() => requestRemovePost(post)} style={{ padding: 8, background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: 14 }} title="Remove">×</button>
                        )}
                      </div>
                      <div style={{ padding: '12px 16px 16px' }}>
                        {post.text && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: 'rgba(255,255,255,0.98)', whiteSpace: 'pre-wrap' }}>{post.text}</p>}
                        {(post.photoUrl || (post.mediaUrls && post.mediaUrls[0])) && (
                          <img src={post.photoUrl || post.mediaUrls[0]} alt="" style={{ marginTop: 12, maxWidth: '100%', borderRadius: 12, display: 'block' }} />
                        )}
                        <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{new Date(post.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!postToRemove}
        title="Remove post?"
        message="This post will be permanently removed."
        confirmLabel="Remove"
        onConfirm={() => postToRemove && removePost(postToRemove)}
        onCancel={() => setPostToRemove(null)}
      />
    </div>
  )
}
