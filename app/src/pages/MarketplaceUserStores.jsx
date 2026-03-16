import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { collection, getDocs, query, orderBy, limit, doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight } from '../theme'
import { getCategoryLabel } from '../lib/marketplaceCategories'

const STORE_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

export default function MarketplaceUserStores() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const categoryFilter = searchParams.get('category') || null
  const [userStoreItems, setUserStoreItems] = useState([])
  const [usersMap, setUsersMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState([])
  const [togglingFavoriteId, setTogglingFavoriteId] = useState(null)
  const currentUserId = auth.currentUser?.uid

  async function loadItems() {
    setLoadError(null)
    setLoading(true)
    try {
      const storeItemsSnap = await getDocs(
        query(
          collection(db, 'marketplaceItems'),
          orderBy('createdAt', 'desc'),
          limit(200)
        )
      )
      const items = storeItemsSnap.docs.map((d) => {
        const data = d.data()
        return { id: data.storeItemId || d.id, authorId: data.authorId || data.storeUserId, ...data }
      }).filter((i) => i.authorId)
      setUserStoreItems(items)

      const authorIds = [...new Set(items.map((i) => i.authorId))]
      const users = await Promise.all(authorIds.map((id) => getDoc(doc(db, 'users', id))))
      const map = {}
      users.forEach((u) => {
        if (u.exists()) map[u.id] = u.data()
      })
      setUsersMap(map)
    } catch (e) {
      console.error('User Stores load error:', e)
      setLoadError(e?.message || 'Could not load items. You may need to create a Firestore index—check the browser console for a link.')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadItems()
  }, [])

  useEffect(() => {
    if (!currentUserId) {
      setFavoriteIds([])
      return
    }
    const unsub = doc(db, 'users', currentUserId)
    getDoc(unsub).then((snap) => {
      if (snap.exists()) setFavoriteIds(snap.data().favoriteItemIds || [])
      else setFavoriteIds([])
    }).catch(() => setFavoriteIds([]))
  }, [currentUserId])

  async function handleToggleFavorite(e, itemKey) {
    e.preventDefault()
    e.stopPropagation()
    if (!currentUserId) return
    setTogglingFavoriteId(itemKey)
    try {
      const userRef = doc(db, 'users', currentUserId)
      const isFav = favoriteIds.includes(itemKey)
      await updateDoc(userRef, isFav ? { favoriteItemIds: arrayRemove(itemKey) } : { favoriteItemIds: arrayUnion(itemKey) })
      setFavoriteIds((prev) => (isFav ? prev.filter((id) => id !== itemKey) : [...prev, itemKey]))
    } catch (err) {
      console.error('Toggle favorite failed:', err)
    }
    setTogglingFavoriteId(null)
  }

  const searchWords = useMemo(() =>
    (searchQuery || '').trim().toLowerCase().split(/\s+/).filter((w) => w.length > 0),
  [searchQuery])

  const filteredItems = useMemo(() => {
    let items = userStoreItems
    if (categoryFilter) {
      items = items.filter((item) => (item.category || 'misc') === categoryFilter)
    }
    if (searchWords.length > 0) {
      items = items.filter((item) => {
        const author = usersMap[item.authorId]
        const username = (author?.username || '').toLowerCase()
        const searchable = [item.name || '', item.description || '', username].join(' ').toLowerCase()
        return searchWords.some((word) => searchable.includes(word))
      })
    }
    const minCents = priceMin !== '' ? Math.round(parseFloat(priceMin) || 0) * 100 : null
    const maxCents = priceMax !== '' ? Math.round(parseFloat(priceMax) || 0) * 100 : null
    if (minCents != null) items = items.filter((item) => (item.priceCents || 0) >= minCents)
    if (maxCents != null) items = items.filter((item) => (item.priceCents || 0) <= maxCents)
    if (favoritesOnly && favoriteIds.length > 0) {
      items = items.filter((item) => favoriteIds.includes(`${item.authorId}_${item.id}`))
    }
    return items
  }, [userStoreItems, usersMap, searchWords, categoryFilter, priceMin, priceMax, favoritesOnly, favoriteIds])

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
        <h1 style={{ margin: '0 0 8px', fontSize: 24, color: goldLight, fontWeight: 700 }}>User Stores{categoryFilter ? ` — ${getCategoryLabel(categoryFilter)}` : ''}</h1>
        <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Pageant items for sale from community members.</p>
        <input
          id="marketplace-search"
          name="search"
          aria-label="Search user listings"
          type="text"
          placeholder="Search user listings…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: '100%', padding: 14, fontSize: 16, border: '2px solid rgba(201,162,39,0.5)', borderRadius: 12, background: 'rgba(0,0,0,0.2)', color: '#fff', outline: 'none', boxSizing: 'border-box', marginBottom: 12 }}
        />
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
          <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Price range:</label>
          <input
            id="marketplace-price-min"
            name="priceMin"
            aria-label="Minimum price"
            type="number"
            step="0.01"
            min="0"
            placeholder="Min $"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            style={{ width: 80, padding: 10, fontSize: 14, border: '2px solid rgba(201,162,39,0.5)', borderRadius: 10, background: 'rgba(0,0,0,0.2)', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
          />
          <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>–</span>
          <input
            id="marketplace-price-max"
            name="priceMax"
            aria-label="Maximum price"
            type="number"
            step="0.01"
            min="0"
            placeholder="Max $"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            style={{ width: 80, padding: 10, fontSize: 14, border: '2px solid rgba(201,162,39,0.5)', borderRadius: 10, background: 'rgba(0,0,0,0.2)', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
          />
          {currentUserId && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
              <input id="marketplace-favorites-only" name="favoritesOnly" type="checkbox" checked={favoritesOnly} onChange={(e) => setFavoritesOnly(e.target.checked)} aria-label="Show favorites only" />
              Favorites only
            </label>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ ...boxStyle, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading…</div>
      ) : loadError ? (
        <div style={boxStyle}>
          <p style={{ margin: '0 0 12px', color: '#ff9c9c' }}>{loadError}</p>
          <button onClick={loadItems} style={{ padding: '10px 20px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Try again</button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>No user store listings yet. Add items from Manage My Store on the marketplace.</p></div>
      ) : (
        <div style={{ padding: '0 24px 24px', maxWidth: 640, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
          {filteredItems.map((item) => {
            const author = usersMap[item.authorId]
            const username = author?.username || 'User'
            const itemKey = `${item.authorId}_${item.id}`
            const isFav = favoriteIds.includes(itemKey)
            return (
              <Link key={itemKey} to={`/user/marketplace/item/${item.authorId}/${item.id}`} style={{ textDecoration: 'none', position: 'relative' }}>
                {currentUserId && (
                  <button
                    type="button"
                    onClick={(e) => handleToggleFavorite(e, itemKey)}
                    disabled={togglingFavoriteId === itemKey}
                    aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.5)', color: isFav ? '#e74c3c' : 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}
                  >
                    {isFav ? '♥' : '♡'}
                  </button>
                )}
                <div style={{ background: '#fff', borderRadius: 14, border: '1px solid rgba(201,162,39,0.3)', overflow: 'hidden', cursor: 'pointer', color: '#000' }}>
                  {item.photoUrl ? <img src={item.photoUrl} alt="" style={{ width: '100%', aspectRatio: 1, objectFit: 'cover' }} /> : <div style={{ width: '100%', aspectRatio: 1, background: 'rgba(201,162,39,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: gold }}>{STORE_SVG}</div>}
                  <div style={{ padding: 12 }}>
                    <strong style={{ color: '#000', fontSize: 14, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</strong>
                    {item.category && <span style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', background: 'rgba(201,162,39,0.2)', color: '#1a1428', borderRadius: 6, fontSize: 11 }}>{getCategoryLabel(item.category)}</span>}
                    <span style={{ color: '#000', fontWeight: 600, fontSize: 14, display: 'block', marginTop: 4 }}>${((item.priceCents || 0) / 100).toFixed(2)}</span>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#333' }}>@{username}</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
