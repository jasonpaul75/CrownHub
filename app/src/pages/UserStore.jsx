import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { collection, getDocs, doc, getDoc, addDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'
import { getCategoryLabel, isServiceCategory } from '../lib/marketplaceCategories'

const STORE_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const SHARE_SVG = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
)

export default function UserStore() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const currentUserId = auth.currentUser?.uid
  const isOwner = currentUserId === userId
  const [profile, setProfile] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [sharingId, setSharingId] = useState(null)

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const [userSnap, itemsSnap] = await Promise.all([
          getDoc(doc(db, 'users', userId)),
          getDocs(collection(db, 'users', userId, 'storeItems')),
        ])
        if (userSnap.exists()) setProfile({ id: userSnap.id, ...userSnap.data() })
        const list = itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setItems(list)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  async function handleShareItem(item) {
    if (!currentUserId || isOwner) return
    setSharingId(item.id)
    try {
      const userSnap = await getDoc(doc(db, 'users', currentUserId))
      const username = userSnap.exists() ? userSnap.data().username || 'User' : 'User'
      const text = `${item.name}${item.description ? ` — ${item.description}` : ''} · $${((item.priceCents || 0) / 100).toFixed(2)}`
      const sharedFrom = {
        authorId: userId,
        authorUsername: profile?.username || 'User',
        text: `Listing from @${profile?.username || 'User'}: ${text}`,
        photoUrl: item.photoUrl,
        storeItemId: item.id,
        storeUserId: userId,
      }
      await addDoc(collection(db, 'users', currentUserId, 'posts'), {
        postType: 'shared_store_item',
        isShared: true,
        sharedFrom,
        authorId: currentUserId,
        authorUsername: username,
        visibility: 'public',
        createdAt: new Date().toISOString(),
      })
      setSharingId(null)
    } catch (e) {
      console.error(e)
      setSharingId(null)
    }
  }

  const boxStyle = {
    maxWidth: 640,
    width: '100%',
    margin: '0 auto 24px',
    padding: 24,
    ...cardGlass,
    borderRadius: 20,
    boxSizing: 'border-box',
  }

  return (
    <div style={{ maxWidth: 800, width: '100%' }}>
      <button
        onClick={() => navigate(-1)}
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
        ← Back
      </button>

      <div style={{ ...boxStyle, marginTop: 44 }}>
        <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>
          {(profile?.username ? `@${profile.username}` : 'User')}&apos;s Store
        </h1>
        <Link to={`/user/profile/${userId}`} style={{ color: goldLight, fontSize: 14, textDecoration: 'none' }}>View profile →</Link>
      </div>

      {loading ? (
        <div style={{ ...boxStyle, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading…</div>
      ) : items.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No items for sale yet.</p>
        </div>
      ) : (
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 24px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 20 }}>
          {items.map((item) => (
            <Link key={item.id} to={`/user/marketplace/item/${userId}/${item.id}`} style={{ textDecoration: 'none' }}>
            <div style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(201,162,39,0.3)', position: 'relative', cursor: 'pointer', color: '#000' }}>
              {item.photoUrl ? <img src={item.photoUrl} alt="" style={{ width: '100%', aspectRatio: 1, objectFit: 'cover' }} /> : <div style={{ width: '100%', aspectRatio: 1, background: 'rgba(201,162,39,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: gold }}>{STORE_SVG}</div>}
              <div style={{ padding: 16 }}>
                <strong style={{ color: '#000', fontSize: 16, display: 'block' }}>{item.name}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {item.category && <span style={{ padding: '2px 8px', background: 'rgba(201,162,39,0.2)', color: '#1a1428', borderRadius: 6, fontSize: 12 }}>{getCategoryLabel(item.category)}</span>}
                  {(item.itemType === 'service' || isServiceCategory(item.category)) && <span style={{ padding: '2px 8px', background: 'rgba(100,150,255,0.25)', color: '#1a3a5c', borderRadius: 6, fontSize: 12 }}>Service</span>}
                  {item.durationMinutes && <span style={{ padding: '2px 8px', background: 'rgba(0,0,0,0.08)', color: '#333', borderRadius: 6, fontSize: 12 }}>{item.durationMinutes} min</span>}
                </div>
                {item.description && <p style={{ margin: '8px 0', fontSize: 14, color: '#333', lineHeight: 1.4 }}>{item.description}</p>}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#000', fontWeight: 700, fontSize: 18 }}>${((item.priceCents || 0) / 100).toFixed(2)}</span>
                  {!isOwner && currentUserId && (
                    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleShareItem(item); }} disabled={sharingId === item.id} style={{ padding: '8px 12px', background: 'rgba(201,162,39,0.25)', border: '1px solid rgba(201,162,39,0.4)', borderRadius: 8, color: gold, cursor: sharingId === item.id ? 'wait' : 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {SHARE_SVG}
                      {sharingId === item.id ? 'Shared' : 'Share to feed'}
                    </button>
                  )}
                </div>
              </div>
            </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
