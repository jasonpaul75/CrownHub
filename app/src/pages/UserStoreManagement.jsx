import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  doc, getDoc, addDoc, collection, deleteDoc, onSnapshot, setDoc, query, where, orderBy, getDocs, updateDoc,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage, functions, httpsCallable } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'
import { MARKETPLACE_CATEGORIES, isServiceCategory } from '../lib/marketplaceCategories'

export default function UserStoreManagement() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const currentUserId = auth.currentUser?.uid
  const isOwner = currentUserId === userId
  const [profile, setProfile] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [addName, setAddName] = useState('')
  const [addDescription, setAddDescription] = useState('')
  const [addPrice, setAddPrice] = useState('')
  const [addShipping, setAddShipping] = useState('')
  const [addQuantity, setAddQuantity] = useState('1')
  const [addCategory, setAddCategory] = useState('')
  const [addDuration, setAddDuration] = useState('')
  const [addAllowsBooking, setAddAllowsBooking] = useState(false)
  const [addPhotoFile, setAddPhotoFile] = useState(null)
  const [addError, setAddError] = useState('')
  const [addSuccess, setAddSuccess] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [purchaseRequests, setPurchaseRequests] = useState([])
  const [connectLoading, setConnectLoading] = useState(false)
  const [connectMessage, setConnectMessage] = useState('')
  const [userDoc, setUserDoc] = useState(null)
  const [availabilitySlots, setAvailabilitySlots] = useState([])
  const [vendorBookings, setVendorBookings] = useState([])
  const [slotDate, setSlotDate] = useState('')
  const [slotStart, setSlotStart] = useState('09:00')
  const [slotEnd, setSlotEnd] = useState('10:00')
  const [addSlotLoading, setAddSlotLoading] = useState(false)
  const [deletingSlotId, setDeletingSlotId] = useState(null)
  const [updatingBookingId, setUpdatingBookingId] = useState(null)
  const [marketplaceSales, setMarketplaceSales] = useState([])
  const [fulfillmentMap, setFulfillmentMap] = useState({})
  const [markingShippedId, setMarkingShippedId] = useState(null)
  const fileInputRef = useRef(null)

  const hasBookableServices = items.some((i) => i.itemType === 'service' && i.allowsBooking)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }
    if (!isOwner) {
      setLoading(false)
      return
    }
    const unsubUser = onSnapshot(doc(db, 'users', userId), (snap) => {
      if (snap.exists()) {
        const data = snap.data()
        setProfile({ id: snap.id, ...data })
        setUserDoc(data)
      }
    })
    const unsub = onSnapshot(
      collection(db, 'users', userId, 'storeItems'),
      async (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data(), _ref: d.ref }))
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setItems(list)
        for (const item of list) {
          const marketplaceId = `${userId}_${item.id}`
          try {
            const { _ref, ...itemData } = item
            const marketplaceDoc = {
              ...itemData,
              storeItemId: item.id,
              storeUserId: userId,
            }
            await setDoc(doc(db, 'marketplaceItems', marketplaceId), marketplaceDoc, { merge: true })
          } catch (e) {
            console.error('Sync to marketplace failed for', item.id, e)
          }
        }
      },
      (err) => {
        console.error('storeItems snapshot error:', err)
        setLoading(false)
      }
    )
    setLoading(false)
    return () => {
      unsub()
      if (typeof unsubUser === 'function') unsubUser()
    }
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId || !isOwner) return
    const unsub = onSnapshot(collection(db, 'users', userId, 'purchaseRequests'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPurchaseRequests(list)
    })
    return () => unsub()
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId || !isOwner) return
    const unsub = onSnapshot(collection(db, 'users', userId, 'availability'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const today = new Date().toISOString().slice(0, 10)
      list.sort((a, b) => {
        const dA = a.date || ''
        const dB = b.date || ''
        if (dA !== dB) return dA.localeCompare(dB)
        return (a.startTime || '').localeCompare(b.startTime || '')
      })
      setAvailabilitySlots(list.filter((s) => (s.date || '') >= today))
    })
    return () => unsub()
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId || !isOwner) return
    const unsub = onSnapshot(
      query(collection(db, 'vendorBookings'), where('vendorId', '==', userId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setVendorBookings(list)
      }
    )
    return () => unsub()
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId || !isOwner) return
    const unsub = onSnapshot(
      query(
        collection(db, 'marketplaceOrders'),
        where('sellerIds', 'array-contains', userId),
        orderBy('createdAt', 'desc'),
      ),
      (snap) => {
        setMarketplaceSales(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      },
      (err) => console.error('marketplaceSales snapshot error:', err),
    )
    return () => unsub()
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId || !isOwner || marketplaceSales.length === 0) {
      setFulfillmentMap({})
      return
    }
    let cancelled = false
    async function load() {
      const map = {}
      for (const sale of marketplaceSales) {
        try {
          const snap = await getDoc(doc(db, 'marketplaceOrders', sale.id, 'fulfillment', userId))
          if (cancelled) return
          if (snap.exists()) map[sale.id] = snap.data().status || 'pending'
          else map[sale.id] = 'pending'
        } catch {
          if (!cancelled) map[sale.id] = 'pending'
        }
      }
      if (!cancelled) setFulfillmentMap(map)
    }
    load()
    return () => { cancelled = true }
  }, [userId, isOwner, marketplaceSales])

  async function handleMarkShipped(orderId) {
    if (!userId) return
    setMarkingShippedId(orderId)
    try {
      await setDoc(doc(db, 'marketplaceOrders', orderId, 'fulfillment', userId), {
        status: 'shipped',
        updatedAt: new Date().toISOString(),
      })
      setFulfillmentMap((prev) => ({ ...prev, [orderId]: 'shipped' }))
    } catch (e) {
      console.error('Mark shipped failed:', e)
    }
    setMarkingShippedId(null)
  }

  async function handleAddSlot(e) {
    e.preventDefault()
    if (!userId || !slotDate || !slotStart || !slotEnd) return
    const today = new Date().toISOString().slice(0, 10)
    if (slotDate < today) {
      setAddSlotLoading(false)
      return
    }
    setAddSlotLoading(true)
    try {
      await addDoc(collection(db, 'users', userId, 'availability'), {
        date: slotDate,
        startTime: slotStart,
        endTime: slotEnd,
      })
      setSlotDate('')
      setSlotStart('09:00')
      setSlotEnd('10:00')
    } catch (err) {
      console.error('Could not add slot:', err)
    }
    setAddSlotLoading(false)
  }

  async function handleDeleteSlot(slot) {
    if (!slot.id) return
    setDeletingSlotId(slot.id)
    try {
      await deleteDoc(doc(db, 'users', userId, 'availability', slot.id))
    } catch (e) {
      console.error(e)
    }
    setDeletingSlotId(null)
  }

  async function handleBookingStatus(booking, status) {
    if (!booking?.id) return
    setUpdatingBookingId(booking.id)
    try {
      await updateDoc(doc(db, 'vendorBookings', booking.id), { status })
      // Notify the buyer in-app
      if (booking.buyerId && (status === 'accepted' || status === 'declined')) {
        await addDoc(collection(db, 'users', booking.buyerId, 'notifications'), {
          type: 'booking_status',
          status,
          bookingId: booking.id,
          vendorId: userId,
          vendorUsername: profile?.username || 'Vendor',
          itemName: booking.itemName,
          slotDate: booking.slotDate,
          slotStart: booking.slotStart,
          slotEnd: booking.slotEnd,
          read: false,
          createdAt: new Date().toISOString(),
        })
      }
    } catch (e) {
      console.error(e)
    }
    setUpdatingBookingId(null)
  }

  async function uploadPhoto(file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `users/${userId}/store/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    const storageRef = ref(storage, path)
    await uploadBytes(storageRef, file)
    return getDownloadURL(storageRef)
  }

  async function handleAddItem(e) {
    e.preventDefault()
    if (!isOwner || !userId) return
    const name = addName.trim()
    const description = addDescription.trim()
    const priceCents = Math.round(parseFloat(addPrice || '0') * 100)
    const shippingCents = Math.round(parseFloat(addShipping || '0') * 100)
    if (!name) {
      setAddError('Enter item name.')
      return
    }
    if (!addPhotoFile) {
      setAddError('Add a photo.')
      return
    }
    if (!addCategory) {
      setAddError('Choose a category.')
      return
    }
    setAddError('')
    setAddSuccess(false)
    setAdding(true)
    try {
      const userSnap = await getDoc(doc(db, 'users', userId))
      const userData = userSnap.exists() ? userSnap.data() : {}
      const username = userData.username || 'User'
      const photoUrl = await uploadPhoto(addPhotoFile)
      const quantity = Math.max(1, parseInt(addQuantity, 10) || 1)
      const isService = isServiceCategory(addCategory)
      const itemData = {
        name,
        description: description || null,
        priceCents: priceCents || 0,
        shippingCents: isService ? 0 : shippingCents || 0,
        quantity: isService ? 1 : quantity,
        category: addCategory,
        itemType: isService ? 'service' : 'product',
        durationMinutes: isService ? (parseInt(addDuration, 10) || null) : null,
        allowsBooking: isService ? !!addAllowsBooking : false,
        photoUrl,
        authorId: userId,
        authorUsername: username,
        createdAt: new Date().toISOString(),
      }
      const itemRef = await addDoc(collection(db, 'users', userId, 'storeItems'), itemData)
      const marketplaceDoc = {
        ...itemData,
        storeItemId: itemRef.id,
        storeUserId: userId,
      }
      await setDoc(doc(db, 'marketplaceItems', `${userId}_${itemRef.id}`), marketplaceDoc)
      await addDoc(collection(db, 'users', userId, 'posts'), {
        postType: 'store_item',
        storeItemId: itemRef.id,
        text: `${name}${description ? ` — ${description}` : ''} · $${((priceCents || 0) / 100).toFixed(2)}`,
        photoUrl,
        authorId: userId,
        authorUsername: username,
        authorPhotoUrl: userData.photoUrl || null,
        visibility: 'public',
        createdAt: new Date().toISOString(),
      })
      setAddName('')
      setAddDescription('')
      setAddPrice('')
      setAddShipping('')
      setAddQuantity('1')
      setAddCategory('')
      setAddDuration('')
      setAddAllowsBooking(false)
      setAddPhotoFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setAddSuccess(true)
      setTimeout(() => setAddSuccess(false), 3000)
    } catch (err) {
      setAddError(err.message || 'Could not add item.')
    }
    setAdding(false)
  }

  async function handleDelete(item) {
    if (!item._ref) return
    setDeletingId(item.id)
    try {
      await deleteDoc(item._ref)
      const marketplaceRef = doc(db, 'marketplaceItems', `${userId}_${item.id}`)
      await deleteDoc(marketplaceRef).catch(() => {})
    } catch (e) {
      console.error(e)
    }
    setDeletingId(null)
  }

  if (!userId) return null
  if (!isOwner) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
        <p>You can only manage your own store.</p>
        <button onClick={() => navigate(`/user/profile/${userId}`)} style={{ marginTop: 12, padding: '10px 20px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}>Back to profile</button>
      </div>
    )
  }

  const boxStyle = { padding: 24, marginBottom: 20, ...cardGlass, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }
  const inputStyle = { width: '100%', padding: 12, fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.08)', color: '#fff', boxSizing: 'border-box' }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <button onClick={() => navigate(`/user/profile/${userId}`)} style={{ position: 'fixed', top: 'calc(64px + env(safe-area-inset-top))', left: 'max(12px, env(safe-area-inset-left))', zIndex: 99998, padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>
        ← Back to profile
      </button>

      <div style={{ ...boxStyle, marginTop: 44 }}>
        <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>Manage My Store</h1>
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>Add items for sale. Each item creates a post on your profile.</p>
        <p style={{ margin: '12px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.9)', padding: 12, background: 'rgba(201,162,39,0.15)', borderRadius: 8, border: '1px solid rgba(201,162,39,0.3)' }}>
          <strong>Crown Hub charges a 10% transaction fee on each sale (excluding tax).</strong> Payment processing (~2.9%) is included in the buyer&apos;s total. High-volume sellers may qualify for lower fees (8% or 6%). See <Link to="/terms" style={{ color: gold, textDecoration: 'underline' }}>Terms of Service</Link> for details.
        </p>
      </div>

      {/* Stripe Connect for receiving marketplace payments */}
      <div style={{ ...boxStyle, background: 'rgba(80,60,120,0.4)', border: '1px solid rgba(201,162,39,0.5)' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 18, color: goldLight }}>Receive payments</h2>
        <p style={{ margin: '0 0 12px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
          Connect Stripe to receive payouts when buyers purchase your items through the cart and checkout. Fee revenue supports platform moderation, promotion, seller protections, and tools to help your listings succeed.
        </p>
        {userDoc?.stripeConnectAccountId ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ color: '#90EE90', fontWeight: 600 }}>✓ Stripe connected</span>
            <button
              type="button"
              disabled={connectLoading}
              onClick={async () => {
                setConnectLoading(true)
                setConnectMessage('')
                try {
                  const createLink = httpsCallable(functions, 'createAccountLink')
                  const { data } = await createLink({ type: 'account_update', origin: window.location.origin, returnPath: `/user/profile/${userId}/store` })
                  if (data?.url) window.location.href = data.url
                  else setConnectMessage('Could not open Stripe.')
                } catch (err) {
                  setConnectMessage(err.message || 'Could not open Stripe dashboard.')
                }
                setConnectLoading(false)
              }}
              style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: connectLoading ? 'wait' : 'pointer', fontSize: 14 }}
            >
              {connectLoading ? 'Opening…' : 'Manage Stripe'}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={connectLoading}
              onClick={async () => {
                setConnectLoading(true)
                setConnectMessage('')
                try {
                  const createAccount = httpsCallable(functions, 'createConnectAccount')
                  await createAccount({})
                  const createLink = httpsCallable(functions, 'createAccountLink')
                  const { data } = await createLink({ origin: window.location.origin, returnPath: `/user/profile/${userId}/store` })
                  if (data?.url) window.location.href = data.url
                  else setConnectMessage('Account created. Refresh to continue.')
                } catch (err) {
                  setConnectMessage(err.message || 'Could not connect Stripe.')
                }
                setConnectLoading(false)
              }}
              style={{ padding: '10px 20px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: connectLoading ? 'wait' : 'pointer', fontSize: 14 }}
            >
              {connectLoading ? 'Connecting…' : 'Connect Stripe to receive payments'}
            </button>
            {connectMessage && <p style={{ margin: '8px 0 0', fontSize: 13, color: connectMessage.includes('Could not') ? '#ff9c9c' : 'rgba(255,255,255,0.9)' }}>{connectMessage}</p>}
          </>
        )}
      </div>

      <div style={boxStyle}>
        <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>Add item</h2>
        <form onSubmit={handleAddItem} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" placeholder="Item name" value={addName} onChange={(e) => setAddName(e.target.value)} style={inputStyle} />
          <select value={addCategory} onChange={(e) => { setAddCategory(e.target.value); if (!isServiceCategory(e.target.value)) { setAddDuration(''); setAddAllowsBooking(false); } }} style={{ ...inputStyle, background: '#fff', color: '#000' }} required>
            <option value="">Choose category (required)</option>
            {MARKETPLACE_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug} style={{ color: '#000', background: '#fff' }}>{cat.label}</option>
            ))}
          </select>
          {isServiceCategory(addCategory) && (
            <>
              <input type="number" min="15" step="15" placeholder="Duration (minutes) — e.g. 60 for 1 hour" value={addDuration} onChange={(e) => setAddDuration(e.target.value)} style={inputStyle} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'rgba(255,255,255,0.95)', fontSize: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={addAllowsBooking} onChange={(e) => setAddAllowsBooking(e.target.checked)} />
                Allow booking — customers can request appointments
              </label>
            </>
          )}
          <textarea placeholder="Description" value={addDescription} onChange={(e) => setAddDescription(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
          <input type="number" step="0.01" min="0" placeholder="Price ($)" value={addPrice} onChange={(e) => setAddPrice(e.target.value)} style={inputStyle} />
          {!isServiceCategory(addCategory) && (
            <>
              <input type="number" step="0.01" min="0" placeholder="Shipping ($) — optional" value={addShipping} onChange={(e) => setAddShipping(e.target.value)} style={inputStyle} />
              <input type="number" min="1" placeholder="Quantity" value={addQuantity} onChange={(e) => setAddQuantity(e.target.value)} style={inputStyle} title="Number of units available for sale. Item is removed from store when sold out." />
            </>
          )}
          <div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => setAddPhotoFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
            <button type="button" onClick={() => fileInputRef.current?.click()} style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, color: '#fff', cursor: 'pointer', fontSize: 14 }}>
              {addPhotoFile ? addPhotoFile.name : 'Choose photo'}
            </button>
          </div>
          {addError && <p style={{ margin: 0, color: '#ff9c9c', fontSize: 13 }}>{addError}</p>}
          {addSuccess && <p style={{ margin: 0, color: '#90EE90', fontSize: 13 }}>Item added! It will appear in Your Items and the User Stores feed.</p>}
          <button type="submit" disabled={adding} style={{ padding: '12px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: adding ? 'not-allowed' : 'pointer', opacity: adding ? 0.7 : 1 }}>
            {adding ? 'Adding…' : 'Add item & post to feed'}
          </button>
        </form>
      </div>

      {purchaseRequests.length > 0 && (
        <>
          <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Purchase requests ({purchaseRequests.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {purchaseRequests.map((req) => (
              <div key={req.id} style={{ ...boxStyle, display: 'flex', gap: 16, alignItems: 'center' }}>
                {req.photoUrl && <img src={req.photoUrl} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ color: '#fff' }}>{req.itemName}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: gold }}>${((req.priceCents || 0) / 100).toFixed(2)}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>Request from @{req.buyerUsername}</p>
                </div>
                <Link to={`/user/profile/${req.buyerId}`} style={{ padding: '8px 14px', background: gold, color: '#1a1428', borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>Contact buyer</Link>
              </div>
            ))}
          </div>
        </>
      )}

      {hasBookableServices && (
        <div style={boxStyle}>
          <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>My availability</h2>
          <p style={{ margin: '0 0 12px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Add time slots when customers can book your services. Only future slots are shown.</p>
          <form onSubmit={handleAddSlot} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
            <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} style={{ ...inputStyle, flex: '1 1 140px' }} required />
            <input type="time" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} style={{ ...inputStyle, width: 100 }} />
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>to</span>
            <input type="time" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} style={{ ...inputStyle, width: 100 }} />
            <button type="submit" disabled={addSlotLoading} style={{ padding: '10px 20px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: addSlotLoading ? 'wait' : 'pointer', fontSize: 14 }}>
              {addSlotLoading ? 'Adding…' : 'Add slot'}
            </button>
          </form>
          {availabilitySlots.length === 0 ? (
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>No upcoming slots. Add some above so customers can book.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {availabilitySlots.map((slot) => (
                <div key={slot.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(0,0,0,0.25)', borderRadius: 10 }}>
                  <span style={{ color: '#fff', fontSize: 14 }}>{slot.date} · {slot.startTime}–{slot.endTime}</span>
                  <button type="button" onClick={() => handleDeleteSlot(slot)} disabled={deletingSlotId === slot.id} style={{ padding: '6px 12px', background: 'rgba(255,100,100,0.3)', color: '#ff9c9c', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 6, cursor: deletingSlotId === slot.id ? 'wait' : 'pointer', fontSize: 12 }}>
                    {deletingSlotId === slot.id ? '…' : 'Remove'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {vendorBookings.length > 0 && (
        <>
          <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Booking requests ({vendorBookings.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {vendorBookings.map((b) => (
              <div key={b.id} style={{ ...boxStyle, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ color: '#fff' }}>{b.itemName}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: gold }}>{b.slotDate} · {b.slotStart}–{b.slotEnd}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>From @{b.buyerUsername || 'Buyer'}</p>
                  <span style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', background: b.status === 'accepted' ? 'rgba(100,200,100,0.3)' : b.status === 'declined' ? 'rgba(255,100,100,0.2)' : 'rgba(201,162,39,0.2)', color: b.status === 'accepted' ? '#90EE90' : b.status === 'declined' ? '#ff9c9c' : goldLight, borderRadius: 6, fontSize: 12 }}>{b.status}</span>
                </div>
                {b.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => handleBookingStatus(b, 'accepted')} disabled={updatingBookingId === b.id} style={{ padding: '8px 14px', background: 'rgba(100,200,100,0.4)', color: '#90EE90', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, cursor: updatingBookingId === b.id ? 'wait' : 'pointer', fontSize: 13 }}>Accept</button>
                    <button type="button" onClick={() => handleBookingStatus(b, 'declined')} disabled={updatingBookingId === b.id} style={{ padding: '8px 14px', background: 'rgba(255,100,100,0.3)', color: '#ff9c9c', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, cursor: updatingBookingId === b.id ? 'wait' : 'pointer', fontSize: 13 }}>Decline</button>
                  </div>
                )}
                {b.status !== 'pending' && <Link to={`/user/profile/${b.buyerId}`} style={{ padding: '8px 14px', background: gold, color: '#1a1428', borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>View buyer</Link>}
              </div>
            ))}
          </div>
        </>
      )}

      {marketplaceSales.length > 0 && (
        <>
          <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Cart sales ({marketplaceSales.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {marketplaceSales.map((sale) => {
              const myItems = (sale.items || []).filter((it) => it.sellerId === userId)
              const myTotal = myItems.reduce((sum, it) => sum + ((it.priceCents || 0) + (it.shippingCents || 0)) * (it.quantity || 1), 0)
              return (
                <div key={sale.id} style={{ ...boxStyle, display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Order #{sale.id.slice(-8)}</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#fff' }}>
                      {myItems.map((it) => `${it.name || 'Item'} × ${it.quantity || 1}`).join(', ')}
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: gold }}>${(myTotal / 100).toFixed(2)} net</p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                      Sold to @{sale.buyerUsername || 'Buyer'}
                    </p>
                    <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                      {sale.createdAt?.toDate ? sale.createdAt.toDate().toLocaleString() : sale.createdAt ? new Date(sale.createdAt).toLocaleString() : ''}
                    </p>
                    <span style={{ display: 'inline-block', marginTop: 8, padding: '4px 10px', background: fulfillmentMap[sale.id] === 'shipped' ? 'rgba(100,200,100,0.3)' : 'rgba(201,162,39,0.2)', color: fulfillmentMap[sale.id] === 'shipped' ? '#90EE90' : goldLight, borderRadius: 6, fontSize: 12 }}>{fulfillmentMap[sale.id] === 'shipped' ? 'Shipped' : 'Pending'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                    {fulfillmentMap[sale.id] !== 'shipped' && (
                      <button type="button" onClick={() => handleMarkShipped(sale.id)} disabled={markingShippedId === sale.id} style={{ padding: '8px 14px', background: gold, color: '#1a1428', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: markingShippedId === sale.id ? 'wait' : 'pointer' }}>
                        {markingShippedId === sale.id ? '…' : 'Mark as shipped'}
                      </button>
                    )}
                    <Link to={`/user/profile/${sale.buyerId}`} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                      Contact buyer
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {(marketplaceSales.length > 0 || items.length > 0) && (
        <div style={boxStyle}>
          <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Analytics</h2>
          {marketplaceSales.length > 0 ? (
            <>
              <p style={{ margin: '0 0 8px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                <strong>Total sales:</strong> {marketplaceSales.length}
              </p>
              <p style={{ margin: '0 0 8px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                <strong>Total revenue:</strong> ${(marketplaceSales.reduce((sum, s) => {
                  const myItems = (s.items || []).filter((it) => it.sellerId === userId)
                  return sum + myItems.reduce((s2, it) => s2 + ((it.priceCents || 0) + (it.shippingCents || 0)) * (it.quantity || 1), 0)
                }, 0) / 100).toFixed(2)}
              </p>
              <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                <strong>Sales this month:</strong> {marketplaceSales.filter((s) => {
                  const t = s.createdAt?.toDate ? s.createdAt.toDate() : s.createdAt ? new Date(s.createdAt) : null
                  if (!t) return false
                  const now = new Date()
                  return t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear()
                }).length}
              </p>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>No sales yet. Sales and trends will appear here.</p>
          )}
        </div>
      )}

      <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Your items ({items.length})</h2>
      {items.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No items yet. Add one above.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item) => (
            <div key={item.id} style={{ ...boxStyle, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              {item.photoUrl && <img src={item.photoUrl} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ color: '#fff', fontSize: 16 }}>{item.name}</strong>
                {item.category && <span style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', background: 'rgba(201,162,39,0.2)', color: goldLight, borderRadius: 6, fontSize: 12 }}>{MARKETPLACE_CATEGORIES.find((c) => c.slug === item.category)?.label ?? item.category}</span>}
                {item.description && <p style={{ margin: '4px 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>{item.description}</p>}
                <span style={{ color: gold, fontWeight: 600 }}>${((item.priceCents || 0) / 100).toFixed(2)}</span>
                {(item.quantity ?? 1) > 1 && <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginLeft: 8 }}>· {(item.quantity ?? 1)} in stock</span>}
                {(item.shippingCents || 0) > 0 && <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginLeft: 8 }}>+ ${((item.shippingCents || 0) / 100).toFixed(2)} shipping</span>}
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>Net payout: ${(((item.priceCents || 0) + (item.shippingCents || 0)) * 0.9 / 100).toFixed(2)} (after 10% fee)</p>
              </div>
              <button type="button" onClick={() => handleDelete(item)} disabled={deletingId === item.id} style={{ padding: '8px 14px', background: 'rgba(255,100,100,0.3)', color: '#ff9c9c', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, cursor: deletingId === item.id ? 'wait' : 'pointer', fontSize: 13 }}>
                {deletingId === item.id ? '…' : 'Delete'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
