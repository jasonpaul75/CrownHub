import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { doc, getDoc, onSnapshot, collection, collectionGroup, query, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, fontSerif } from '../theme'

function isImageUrl(url, mediaTypes, idx) {
  if (!url) return false
  if (mediaTypes?.[idx] === 'video') return false
  if (url.match(/\.(mp4|webm|mov)(\?|$)/i)) return false
  return true
}

function collectPhotosFromPost(post) {
  const urls = []
  const src = post.isShared && post.sharedFrom ? post.sharedFrom : post
  const mediaList = src.mediaUrls?.length ? src.mediaUrls : src.photoUrl ? [src.photoUrl] : []
  const types = src.mediaTypes || post.mediaTypes
  mediaList.forEach((url, idx) => {
    if (url && isImageUrl(url, types, idx)) urls.push(url)
  })
  return urls
}

export default function PhotoGallery() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [fullSizePhoto, setFullSizePhoto] = useState(null)

  const currentUserId = auth.currentUser?.uid
  const isOwner = currentUserId === userId

  useEffect(() => {
    if (!userId) return
    getDoc(doc(db, 'users', userId)).then((userSnap) => {
      if (!userSnap.exists()) {
        setProfile(null)
        setPhotos([])
        setLoading(false)
        return
      }
      const profileData = userSnap.data()
      setProfile({ id: userSnap.id, ...profileData })
    }).catch(() => setLoading(false))
    const allPosts = []
    const visibility = (p) => p.visibility || 'public'
    let profileFriendIds = []
    const mergePhotos = async () => {
      let friendIds = profileFriendIds
      if (!isOwner && allPosts.some((p) => p.isUserPost && visibility(p) === 'friendsOnly')) {
        const profileSnap = await getDoc(doc(db, 'users', userId))
        friendIds = profileSnap.exists() ? (profileSnap.data().friendIds || []) : []
        profileFriendIds = friendIds
      }
      const allPhotos = []
      allPosts.forEach((post) => {
        const vis = visibility(post)
        if (post.isUserPost) {
          if (vis === 'onlyMe' && !isOwner) return
          if (vis === 'friendsOnly' && !isOwner && !friendIds.includes(currentUserId)) return
        }
        collectPhotosFromPost(post).forEach((url) => allPhotos.push(url))
      })
      setPhotos([...new Set(allPhotos)])
      setLoading(false)
    }
    const unsubUser = onSnapshot(collection(db, 'users', userId, 'posts'), (snap) => {
      const userList = allPosts.filter((p) => !p.isUserPost)
      allPosts.length = 0
      allPosts.push(...userList)
      snap.docs.forEach((d) => {
        const data = d.data()
        allPosts.push({ id: d.id, isUserPost: true, ...data })
      })
      mergePhotos()
    }, (err) => { console.error(err); setLoading(false) })
    const unsubEvents = onSnapshot(
      query(collectionGroup(db, 'posts'), where('directorId', '==', userId)),
      (snap) => {
        const eventList = allPosts.filter((p) => p.isUserPost)
        allPosts.length = 0
        allPosts.push(...eventList)
        snap.docs.forEach((d) => {
          const data = d.data()
          const eventId = d.ref.parent?.parent?.id
          allPosts.push({ id: d.id, isUserPost: false, eventId: eventId || null, ...data })
        })
        mergePhotos()
      },
      (err) => { console.error(err); setLoading(false) }
    )
    return () => { unsubUser(); unsubEvents() }
  }, [userId, isOwner, currentUserId])

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading gallery…</div>
  if (!profile) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Profile not found.</div>

  const box = { padding: 24, marginBottom: 24, ...cardGlass, borderRadius: 20 }

  return (
    <div style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
      <button
        onClick={() => navigate(`/user/profile/${userId}`)}
        style={{
          position: 'fixed',
          top: 'calc(64px + env(safe-area-inset-top))',
          left: 'max(12px, env(safe-area-inset-left))',
          zIndex: 99998,
          padding: '8px 16px',
          background: 'rgba(255,255,255,0.2)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.5)',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 14,
        }}
      >
        ← Back to profile
      </button>

      <div style={{ ...box, marginTop: 44 }}>
        <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>Photo Gallery</h1>
        <p style={{ margin: 0, fontSize: 15, color: 'rgba(255,255,255,0.85)' }}>
          Photos from posts by <Link to={`/user/profile/${userId}`} style={{ color: gold, fontWeight: 600 }}>@{profile.username}</Link>
        </p>
      </div>

      {photos.length === 0 ? (
        <div style={box}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No photos in posts yet.</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            padding: '0 24px 24px',
          }}
        >
          {photos.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setFullSizePhoto(url)}
              style={{
                aspectRatio: '1',
                padding: 0,
                border: 'none',
                borderRadius: 12,
                overflow: 'hidden',
                cursor: 'pointer',
                background: 'rgba(255,255,255,0.06)',
              }}
            >
              <img
                src={url}
                alt=""
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </button>
          ))}
        </div>
      )}

      {fullSizePhoto && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10001,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
          onClick={() => setFullSizePhoto(null)}
        >
          <img
            src={fullSizePhoto}
            alt=""
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              borderRadius: 8,
            }}
          />
          <button
            type="button"
            onClick={() => setFullSizePhoto(null)}
            style={{
              position: 'absolute',
              top: 'calc(64px + env(safe-area-inset-top) + 12px)',
              right: 'max(24px, env(safe-area-inset-right))',
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              fontSize: 24,
              cursor: 'pointer',
              lineHeight: 1,
            }}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
