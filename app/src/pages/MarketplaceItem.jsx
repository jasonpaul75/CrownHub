import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { doc, getDoc, addDoc, collection, getDocs, query, where, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'
import { getCategoryLabel, isServiceCategory } from '../lib/marketplaceCategories'
import { useCart } from '../context/CartContext'

const STORE_SVG = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

export default function MarketplaceItem() {
  const { userId: sellerId, itemId } = useParams()
  const navigate = useNavigate()
  const currentUserId = auth.currentUser?.uid
  const { addToCart, inCart, cartCount } = useCart()
  const isOwner = currentUserId === sellerId
  const [seller, setSeller] = useState(null)
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [purchaseSuccess, setPurchaseSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [addQty, setAddQty] = useState(1)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [availabilitySlots, setAvailabilitySlots] = useState([])
  const [bookedSlots, setBookedSlots] = useState([])
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState([])
  const [togglingFavorite, setTogglingFavorite] = useState(false)

  useEffect(() => {
    if (!sellerId || !itemId) return
    async function load() {
      try {
        const [sellerSnap, itemSnap] = await Promise.all([
          getDoc(doc(db, 'users', sellerId)),
          getDoc(doc(db, 'users', sellerId, 'storeItems', itemId)),
        ])
        if (sellerSnap.exists()) setSeller({ id: sellerSnap.id, ...sellerSnap.data() })
        if (itemSnap.exists()) setItem({ id: itemSnap.id, ...itemSnap.data() })
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [sellerId, itemId])

  useEffect(() => {
    if (!sellerId || !itemId || !item) return
    const marketplaceId = `${sellerId}_${itemId}`
    httpsCallable(functions, 'incrementMarketplaceView')({ marketplaceId }).catch(() => {})
  }, [sellerId, itemId, item])

  useEffect(() => {
    if (!currentUserId) { setFavoriteIds([]); return }
    getDoc(doc(db, 'users', currentUserId)).then((snap) => {
      if (snap.exists()) setFavoriteIds(snap.data().favoriteItemIds || [])
      else setFavoriteIds([])
    }).catch(() => setFavoriteIds([]))
  }, [currentUserId])

  async function handleToggleFavorite() {
    if (!currentUserId || !item) return
    const itemKey = `${sellerId}_${itemId}`
    setTogglingFavorite(true)
    try {
      const isFav = favoriteIds.includes(itemKey)
      await updateDoc(doc(db, 'users', currentUserId), isFav ? { favoriteItemIds: arrayRemove(itemKey) } : { favoriteItemIds: arrayUnion(itemKey) })
      setFavoriteIds((prev) => (isFav ? prev.filter((id) => id !== itemKey) : [...prev, itemKey]))
    } catch (err) { console.error('Toggle favorite failed:', err) }
    setTogglingFavorite(false)
  }

  async function handlePurchase() {
    if (!currentUserId || !item || isOwner) return
    setPurchasing(true)
    setError(null)
    try {
      const buyerSnap = await getDoc(doc(db, 'users', currentUserId))
      const buyerUsername = buyerSnap.exists() ? buyerSnap.data().username || 'User' : 'User'
      await addDoc(collection(db, 'users', sellerId, 'purchaseRequests'), {
        buyerId: currentUserId,
        buyerUsername: buyerUsername,
        itemId: item.id,
        itemName: item.name,
        priceCents: item.priceCents || 0,
        photoUrl: item.photoUrl || null,
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
      setPurchaseSuccess(true)
      setTimeout(() => setPurchaseSuccess(false), 4000)
    } catch (err) {
      setError(err.message || 'Could not send purchase request.')
    }
    setPurchasing(false)
  }

  async function handleOpenBookingModal() {
    if (!sellerId) return
    setShowBookingModal(true)
    setSlotsLoading(true)
    setSelectedSlot(null)
    setError(null)
    try {
      const [availSnap, bookingsSnap] = await Promise.all([
        getDocs(collection(db, 'users', sellerId, 'availability')),
        getDocs(query(collection(db, 'vendorBookings'), where('vendorId', '==', sellerId))),
      ])
      const today = new Date().toISOString().slice(0, 10)
      const slots = availSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => (s.date || '') >= today)
      slots.sort((a, b) => {
        const dA = a.date || ''
        const dB = b.date || ''
        if (dA !== dB) return dA.localeCompare(dB)
        return (a.startTime || '').localeCompare(b.startTime || '')
      })
      const booked = bookingsSnap.docs
        .map((d) => d.data())
        .filter((b) => ['pending', 'accepted'].includes(b.status))
      setAvailabilitySlots(slots)
      setBookedSlots(booked)
    } catch (e) {
      console.error(e)
      setError('Could not load availability.')
    }
    setSlotsLoading(false)
  }

  function isSlotBooked(slot) {
    return bookedSlots.some(
      (b) => b.slotDate === slot.date && b.slotStart === slot.startTime && b.slotEnd === slot.endTime
    )
  }

  const availableSlots = availabilitySlots.filter((s) => !isSlotBooked(s))

  async function handleRequestBooking() {
    if (!currentUserId || !item || !selectedSlot) return
    setBookingLoading(true)
    setError(null)
    try {
      const buyerSnap = await getDoc(doc(db, 'users', currentUserId))
      const buyerUsername = buyerSnap.exists() ? buyerSnap.data().username || 'User' : 'User'
      await addDoc(collection(db, 'vendorBookings'), {
        vendorId: sellerId,
        vendorUsername: seller?.username || 'Vendor',
        buyerId: currentUserId,
        buyerUsername,
        serviceItemId: item.id,
        itemName: item.name,
        slotDate: selectedSlot.date,
        slotStart: selectedSlot.startTime,
        slotEnd: selectedSlot.endTime,
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
      setBookingSuccess(true)
      setShowBookingModal(false)
      setSelectedSlot(null)
      setTimeout(() => setBookingSuccess(false), 4000)
    } catch (err) {
      setError(err.message || 'Could not request booking.')
    }
    setBookingLoading(false)
  }

  const isBookableService = item?.itemType === 'service' && item?.allowsBooking

  const boxStyle = {
    maxWidth: 560,
    width: '100%',
    margin: '0 auto 24px',
    padding: 24,
    ...cardGlass,
    borderRadius: 20,
    boxSizing: 'border-box',
    border: '1px solid rgba(201,162,39,0.25)',
  }

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading…</div>
    )
  }
  if (!item) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>
        <p>Item not found.</p>
        <button onClick={() => navigate(-1)} style={{ marginTop: 12, padding: '10px 20px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}>Go back</button>
      </div>
    )
  }

  const price = ((item.priceCents || 0) / 100).toFixed(2)
  const sellerName = seller?.username ? `@${seller.username}` : 'Seller'
  const available = Math.max(0, parseInt(item.quantity, 10) || 1)

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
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
      <button
        onClick={() => navigate('/user/marketplace/cart')}
        style={{
          position: 'fixed',
          top: 'calc(64px + env(safe-area-inset-top))',
          right: 'max(12px, env(safe-area-inset-right))',
          zIndex: 99998,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 14px',
          background: 'rgba(255,255,255,0.2)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.5)',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 14,
        }}
      >
        🛒 {cartCount > 0 && <span style={{ background: gold, color: '#1a1428', borderRadius: 10, minWidth: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{cartCount}</span>}
      </button>

      <div style={{ ...boxStyle, marginTop: 44, overflow: 'hidden' }}>
        <div style={{ width: '100%', aspectRatio: 1, maxHeight: 400, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {item.photoUrl ? (
            <img src={item.photoUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <div style={{ color: gold }}>{STORE_SVG}</div>
          )}
        </div>
        <div style={{ padding: 20, background: 'rgba(26,20,40,0.92)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {item.category && (
              <span style={{ padding: '4px 12px', background: 'rgba(201,162,39,0.25)', color: goldLight, borderRadius: 8, fontSize: 13 }}>
                {getCategoryLabel(item.category)}
              </span>
            )}
            {(item.itemType === 'service' || isServiceCategory(item.category)) && (
              <span style={{ padding: '4px 12px', background: 'rgba(100,150,255,0.25)', color: '#88bbff', borderRadius: 8, fontSize: 13 }}>Service</span>
            )}
            {item.durationMinutes && (
              <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.9)', borderRadius: 8, fontSize: 13 }}>{item.durationMinutes} min</span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontFamily: fontSerif, fontSize: 26, color: goldLight, flex: 1 }}>{item.name}</h1>
            {currentUserId && (
              <button type="button" onClick={handleToggleFavorite} disabled={togglingFavorite} aria-label={favoriteIds.includes(`${sellerId}_${itemId}`) ? 'Remove from favorites' : 'Add to favorites'} style={{ flexShrink: 0, width: 48, height: 48, minWidth: 48, minHeight: 48, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.1)', color: favoriteIds.includes(`${sellerId}_${itemId}`) ? '#e74c3c' : 'rgba(255,255,255,0.8)', cursor: 'pointer', fontSize: 20 }}>{favoriteIds.includes(`${sellerId}_${itemId}`) ? '♥' : '♡'}</button>
            )}
          </div>
          <p style={{ margin: '0 0 16px', fontSize: 18, color: gold, fontWeight: 700 }}>
            ${price}
            {(item.shippingCents || 0) > 0 && <span style={{ fontSize: 15, fontWeight: 500, color: 'rgba(255,255,255,0.85)', marginLeft: 8 }}>+ ${((item.shippingCents || 0) / 100).toFixed(2)} shipping</span>}
            {available > 1 && <span style={{ fontSize: 15, fontWeight: 500, color: 'rgba(255,255,255,0.8)', marginLeft: 8 }}>· {available} in stock</span>}
          </p>
          {item.description && <p style={{ margin: '0 0 16px', fontSize: 15, color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>{item.description}</p>}
          <Link to={`/user/profile/${sellerId}`} style={{ color: goldLight, fontSize: 14, textDecoration: 'none' }}>Sold by {sellerName}</Link>
          <span style={{ color: 'rgba(255,255,255,0.6)', margin: '0 8px' }}>·</span>
          <Link to={`/user/store/${sellerId}`} style={{ color: goldLight, fontSize: 14, textDecoration: 'none' }}>View store</Link>
        </div>
      </div>

      {!isOwner && currentUserId && available > 0 && (
        <div style={{ ...boxStyle }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>Purchase</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            {isBookableService && (
              <button
                type="button"
                onClick={handleOpenBookingModal}
                style={{
                  padding: '14px 28px',
                  background: gold,
                  color: '#1a1428',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Request booking
              </button>
            )}
            {available > 1 && !isBookableService && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={available}
                  value={addQty}
                  onChange={(e) => setAddQty(Math.min(available, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                  style={{ width: 64, padding: 8, fontSize: 16, borderRadius: 8, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(0,0,0,0.3)', color: '#fff', textAlign: 'center' }}
                />
              </div>
            )}
            {!isBookableService && (
              <button
                type="button"
                onClick={() => addToCart({
                  id: item.id,
                  authorId: sellerId,
                  authorUsername: seller?.username || sellerName?.replace('@', '') || 'Seller',
                  name: item.name,
                  priceCents: item.priceCents || 0,
                  shippingCents: item.shippingCents || 0,
                  photoUrl: item.photoUrl || null,
                  category: item.category || null,
                  quantity: available,
                  itemType: item.itemType,
                }, available > 1 ? addQty : 1)}
                style={{
                  padding: '14px 28px',
                  background: gold,
                  color: '#1a1428',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {inCart(sellerId, item.id) ? 'Add more to Cart' : 'Add to Cart'}
              </button>
            )}
            <button
              type="button"
              onClick={handlePurchase}
              disabled={purchasing}
              style={{
                padding: '14px 28px',
                background: 'rgba(255,255,255,0.15)',
                color: goldLight,
                border: `2px solid ${gold}`,
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 600,
                cursor: purchasing ? 'not-allowed' : 'pointer',
                opacity: purchasing ? 0.7 : 1,
              }}
            >
              {purchasing ? 'Sending…' : 'Request to purchase'}
            </button>
          </div>
          <p style={{ margin: '16px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>
            {isBookableService ? 'Request a booking to choose a time slot.' : 'Add to Cart for instant checkout, or request to purchase for manual coordination with the seller.'}
          </p>
          {error && <p style={{ margin: '12px 0 0', color: '#ff9c9c', fontSize: 14 }}>{error}</p>}
          {purchaseSuccess && <p style={{ margin: '12px 0 0', color: '#90EE90', fontSize: 14 }}>Purchase request sent! The seller will contact you.</p>}
          {bookingSuccess && <p style={{ margin: '12px 0 0', color: '#90EE90', fontSize: 14 }}>Booking request sent! The vendor will respond soon.</p>}
        </div>
      )}

      {!isOwner && available === 0 && (
        <div style={{ ...boxStyle }}>
          <p style={{ margin: 0, color: '#ff9c9c', fontWeight: 600 }}>Sold out</p>
        </div>
      )}

      {isOwner && (
        <div style={{ ...boxStyle }}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>This is your listing. <Link to={`/user/profile/${sellerId}/store`} style={{ color: gold, fontWeight: 600 }}>Manage your store</Link></p>
        </div>
      )}

      {showBookingModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            boxSizing: 'border-box',
          }}
          onClick={() => !slotsLoading && !bookingLoading && setShowBookingModal(false)}
        >
          <div
            style={{
              ...boxStyle,
              maxWidth: 420,
              margin: 0,
              maxHeight: '85vh',
              overflow: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: goldLight }}>Request booking</h2>
              <button
                type="button"
                onClick={() => !slotsLoading && !bookingLoading && setShowBookingModal(false)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, cursor: slotsLoading || bookingLoading ? 'wait' : 'pointer', fontSize: 14 }}
              >
                Close
              </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>Choose an available time slot.</p>
            {slotsLoading ? (
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>Loading availability…</p>
            ) : availableSlots.length === 0 ? (
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>No available slots. The vendor may need to add availability in their store.</p>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      style={{
                        padding: '12px 16px',
                        background: selectedSlot?.id === slot.id ? 'rgba(201,162,39,0.35)' : 'rgba(255,255,255,0.08)',
                        color: '#fff',
                        border: selectedSlot?.id === slot.id ? `2px solid ${gold}` : '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 10,
                        cursor: 'pointer',
                        fontSize: 15,
                        textAlign: 'left',
                      }}
                    >
                      {slot.date} · {slot.startTime}–{slot.endTime}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleRequestBooking}
                  disabled={!selectedSlot || bookingLoading}
                  style={{
                    padding: '12px 24px',
                    width: '100%',
                    background: selectedSlot && !bookingLoading ? gold : 'rgba(255,255,255,0.2)',
                    color: selectedSlot && !bookingLoading ? '#1a1428' : 'rgba(255,255,255,0.7)',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 16,
                    fontWeight: 600,
                    cursor: selectedSlot && !bookingLoading ? 'pointer' : 'not-allowed',
                  }}
                >
                  {bookingLoading ? 'Sending…' : selectedSlot ? `Confirm — ${selectedSlot.date} ${selectedSlot.startTime}` : 'Select a slot'}
                </button>
              </>
            )}
            {error && <p style={{ margin: '12px 0 0', color: '#ff9c9c', fontSize: 14 }}>{error}</p>}
          </div>
        </div>
      )}

    </div>
  )
}
