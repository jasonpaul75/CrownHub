import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { db, functions, httpsCallable, auth } from '../firebase'
import { getErrorMessage } from '../errorMessages'
import { cardGlass } from '../theme'
import ReportButton from '../components/ReportButton'

const CART_STORAGE_KEY = 'crownhub_store_cart'

function getPageStyle(storeBackgroundUrl) {
  return {
    minHeight: '100vh',
    backgroundImage: storeBackgroundUrl ? `url(${storeBackgroundUrl})` : 'url(/app-bg.png)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
    color: '#fff',
    padding: 'clamp(12px, 4vw, 24px) clamp(12px, 3vw, 16px) 48px',
    boxSizing: 'border-box',
  }
}

const overlayStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.3) 40%, rgba(0,0,0,0.6) 100%)',
  margin: '-24px -20px -48px',
  padding: '24px 20px 48px',
}

const boxStyle = {
  maxWidth: 720,
  width: '100%',
  margin: '0 auto 24px',
  padding: 'clamp(12px, 4vw, 20px) clamp(12px, 3vw, 16px)',
  ...cardGlass,
  borderRadius: 20,
  boxSizing: 'border-box',
}

const btnPrimary = {
  padding: '12px 24px',
  background: 'linear-gradient(135deg, #6b21a8, #a855f7)',
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
  textDecoration: 'none',
  display: 'inline-block',
}

function loadCartFromStorage(eventId) {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    return data[eventId] || []
  } catch {
    return []
  }
}

function saveCartToStorage(eventId, cart) {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    data[eventId] = cart
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(data))
  } catch {}
}

function ContestantSignUp({ eventId, eventName, divisions, areas, signUpFeeCents, formatPrice, signUpSuccess, signUpError, onSuccess, onDismissError, onError, registrationEnabled, registrationOptionals, registrationMandatoryPrices }) {
  const [form, setForm] = useState({ name: '', email: '', divisionId: '', photoUrl: '', areaIds: [] })
  const [loading, setLoading] = useState(false)
  const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
  const optionalAreas = areas.filter((a) => a.mandatory === false)
  const regOptionals = registrationOptionals || []
  const prices = registrationMandatoryPrices || {}
  const mandatoryCents = mandatoryAreas.reduce((sum, a) => sum + (parseInt(prices[a.id], 10) || 0), 0)
  const optionalTotalCents = regOptionals
    .filter((o) => form.areaIds?.includes(o.areaId))
    .reduce((sum, o) => sum + (o.priceCents || 0), 0)
  const totalCents = registrationEnabled ? mandatoryCents + optionalTotalCents : (signUpFeeCents || 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return
    setLoading(true)
    try {
      const createCheckout = httpsCallable(functions, 'createContestantSignupCheckout')
      const { data } = await createCheckout({
        eventId,
        name: form.name.trim(),
        email: form.email.trim(),
        divisionId: form.divisionId || null,
        photoUrl: form.photoUrl?.trim() || null,
        areaIds: form.areaIds || [],
        origin: window.location.origin,
      })
      if (data?.url) window.location.href = data.url
      else throw new Error('Could not start sign-up.')
    } catch (err) {
      onError?.(err)
      setLoading(false)
    }
  }

  const toggleArea = (areaId) => {
    setForm((f) => ({
      ...f,
      areaIds: f.areaIds?.includes(areaId) ? f.areaIds.filter((id) => id !== areaId) : [...(f.areaIds || []), areaId],
    }))
  }

  if (signUpSuccess) {
    return (
      <div style={{ ...boxStyle, background: '#e8f5e9', marginBottom: 24 }}>
        <p style={{ margin: 0, color: '#fff', fontWeight: 600 }}>You&apos;re signed up! Thank you.</p>
        <p style={{ margin: '8px 0 0 0', color: '#fff', fontSize: 14 }}>Check your email for confirmation. The director will be in touch.</p>
        <button type="button" onClick={onSuccess} style={{ ...btnPrimary, marginTop: 16, padding: '8px 16px' }}>
          Dismiss
        </button>
      </div>
    )
  }

  return (
    <div style={boxStyle}>
      <h2 style={{ marginTop: 0 }}>Contestant sign-up</h2>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>
        Sign up to compete in {eventName || 'this event'}.
        {totalCents > 0 ? ` Total: ${formatPrice(totalCents)} (mandatory + selected optionals)` : ' Free entry.'}
      </p>
      {signUpError && (
        <p style={{ color: '#c00', marginBottom: 12 }}>{signUpError} <button type="button" onClick={onDismissError} style={{ marginLeft: 8, background: 'none', border: 'none', color: 'rgba(255,255,255,0.9)', cursor: 'pointer', textDecoration: 'underline' }}>Dismiss</button></p>
      )}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input type="text" placeholder="Full name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required style={{ width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }} />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required style={{ width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }} />
        {divisions.length > 0 && (
          <>
            <label style={{ fontWeight: 600 }}>Division</label>
            <select value={form.divisionId} onChange={(e) => setForm((f) => ({ ...f, divisionId: e.target.value }))} style={{ width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }}>
              <option value="">Select division…</option>
              {[...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </>
        )}
        {(registrationEnabled ? regOptionals : optionalAreas).length > 0 && (
          <>
            <label style={{ fontWeight: 600 }}>Optional areas of competition</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(registrationEnabled ? regOptionals : optionalAreas.map((a) => ({ areaId: a.id, name: a.name, priceCents: 0 }))).map((opt) => (
                <label key={opt.areaId} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.areaIds?.includes(opt.areaId)} onChange={() => toggleArea(opt.areaId)} />
                  {opt.name}{opt.priceCents > 0 ? ` (${formatPrice(opt.priceCents)})` : ''}
                </label>
              ))}
            </div>
          </>
        )}
        <input type="url" placeholder="Photo URL (optional)" value={form.photoUrl || ''} onChange={(e) => setForm((f) => ({ ...f, photoUrl: e.target.value }))} style={{ width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }} />
        {totalCents > 0 && (
          <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
            By signing up, you agree to our{' '}
            <Link to="/refund" style={{ color: '#e5c76b', textDecoration: 'underline' }}>Refund Policy</Link>.
          </p>
        )}
        <button type="submit" disabled={loading} style={{ ...btnPrimary, padding: '12px 24px' }}>
          {loading ? 'Processing…' : totalCents > 0 ? `Sign up — ${formatPrice(totalCents)}` : 'Sign up (free)'}
        </button>
      </form>
    </div>
  )
}

export default function EventStore({ eventId: eventIdProp }) {
  const { eventId: eventIdParam } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const eventId = eventIdProp ?? eventIdParam
  const [event, setEvent] = useState(null)
  const [products, setProducts] = useState([])
  const [services, setServices] = useState([])
  const [ticketedPortions, setTicketedPortions] = useState([])
  const [areas, setAreas] = useState([])
  const [divisions, setDivisions] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [signUpLoading, setSignUpLoading] = useState(false)
  const [signUpError, setSignUpError] = useState('')
  const [signUpSuccess, setSignUpSuccess] = useState(false)
  const [processingReturn, setProcessingReturn] = useState(false)
  const [expandedSection, setExpandedSection] = useState(null)

  useEffect(() => {
    if (!eventId) {
      setLoading(false)
      setError('Invalid event.')
      return
    }
    async function load() {
      try {
        const eventSnap = await getDoc(doc(db, 'events', eventId))
        if (!eventSnap.exists()) {
          setEvent(null)
          setError('Event not found.')
          setLoading(false)
          return
        }
        const data = eventSnap.data()
        if (!data.publicStoreEnabled) {
          setEvent({ id: eventSnap.id, ...data })
          setError('store_disabled')
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...data })
        setError('')

        const [productsSnap, servicesSnap, portionsSnap, areasSnap, divisionsSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'products')).catch(() => null),
          getDocs(collection(db, 'events', eventId, 'services')).catch(() => null),
          getDocs(collection(db, 'events', eventId, 'ticketedPortions')).catch(() => null),
          getDocs(collection(db, 'events', eventId, 'areas')).catch(() => null),
          getDocs(collection(db, 'events', eventId, 'divisions')).catch(() => null),
        ])
        setProducts(productsSnap?.docs?.map((d) => ({ id: d.id, ...d.data() })) ?? [])
        setServices(servicesSnap?.docs?.map((d) => ({ id: d.id, ...d.data() })) ?? [])
        setTicketedPortions(portionsSnap?.docs?.map((d) => ({ id: d.id, ...d.data() })) ?? [])
        setAreas(areasSnap?.docs?.map((d) => ({ id: d.id, ...d.data() })) ?? [])
        setDivisions(divisionsSnap?.docs?.map((d) => ({ id: d.id, ...d.data() })) ?? [])

      } catch (err) {
        setError(err.message || 'Could not load event.')
        setEvent(null)
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  useEffect(() => {
    if (eventId) setCart(loadCartFromStorage(eventId))
  }, [eventId])

  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    const signup = searchParams.get('signup')
    const checkout = searchParams.get('checkout')

    if (signup === 'success' && sessionId && !searchParams.get('free')) {
      setProcessingReturn(true)
      setSignUpError('')
      const complete = httpsCallable(functions, 'completeContestantSignup')
      complete({ sessionId }).then(() => {
        setSignUpSuccess(true)
        const p = new URLSearchParams(searchParams)
        p.delete('session_id')
        p.set('signup', 'done')
        setSearchParams(p.toString(), { replace: true })
      }).catch((err) => {
        setSignUpError(getErrorMessage(err, 'Could not complete sign-up. Please contact the director.'))
      }).finally(() => { setProcessingReturn(false) })
    } else if (signup === 'success' && searchParams.get('free')) {
      setSignUpSuccess(true)
      const p = new URLSearchParams(searchParams)
      p.delete('free')
      p.set('signup', 'done')
      setSearchParams(p.toString(), { replace: true })
    } else if (checkout === 'success' && sessionId) {
      setProcessingReturn(true)
      setCheckoutError('')
      const hadTickets = cart.some((c) => c.portionId)
      const complete = httpsCallable(functions, 'completeStoreCheckout')
      complete({ sessionId }).then(() => {
        setCart([])
        saveCartToStorage(eventId, [])
        const p = new URLSearchParams(searchParams)
        p.delete('session_id')
        p.set('checkout', 'done')
        if (hadTickets) p.set('tickets', '1')
        setSearchParams(p.toString(), { replace: true })
      }).catch((err) => {
        setCheckoutError(getErrorMessage(err, 'Could not record your order. The director can verify it in Orders.'))
      }).finally(() => setProcessingReturn(false))
    }
  }, [eventId, searchParams, setSearchParams])

  const addToCart = useCallback((product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === product.id)
      let next
      if (idx >= 0) {
        next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty }
      } else {
        next = [...prev, { productId: product.id, name: product.name, price: product.price || 0, quantity: qty }]
      }
      saveCartToStorage(eventId, next)
      return next
    })
  }, [eventId])

  const addServiceToCart = useCallback((service, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.serviceId === service.id)
      let next
      if (idx >= 0) {
        next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty }
      } else {
        next = [...prev, { serviceId: service.id, name: service.name, price: service.price || 0, quantity: qty }]
      }
      saveCartToStorage(eventId, next)
      return next
    })
  }, [eventId])

  const addTicketToCart = useCallback((portion, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.portionId === portion.id)
      let next
      if (idx >= 0) {
        next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty }
      } else {
        next = [...prev, { portionId: portion.id, name: portion.name, price: portion.price || 0, quantity: qty }]
      }
      saveCartToStorage(eventId, next)
      return next
    })
  }, [eventId])

  const cartItemKey = (c) => c.productId ? `product-${c.productId}` : c.serviceId ? `service-${c.serviceId}` : `portion-${c.portionId}`

  const removeFromCart = useCallback((item) => {
    setCart((prev) => {
      const next = prev.filter((c) => !(
        (item.productId && c.productId === item.productId) ||
        (item.serviceId && c.serviceId === item.serviceId) ||
        (item.portionId && c.portionId === item.portionId)
      ))
      saveCartToStorage(eventId, next)
      return next
    })
  }, [eventId])

  const updateCartQuantity = useCallback((item, quantity) => {
    if (quantity < 1) {
      removeFromCart(item)
      return
    }
    setCart((prev) => {
      const next = prev.map((c) => {
        const match =
          (item.productId && c.productId === item.productId) ||
          (item.serviceId && c.serviceId === item.serviceId) ||
          (item.portionId && c.portionId === item.portionId)
        return match ? { ...c, quantity } : c
      })
      saveCartToStorage(eventId, next)
      return next
    })
  }, [eventId, removeFromCart])

  const cartTotal = cart.reduce((sum, c) => sum + (c.price || 0) * (c.quantity || 0), 0)
  const cartCount = cart.reduce((sum, c) => sum + (c.quantity || 0), 0)

  const handleCheckout = async (e) => {
    e.preventDefault()
    const email = (e.target.customerEmail?.value || '').trim()
    if (!email || !email.includes('@')) {
      setCheckoutError('Please enter a valid email.')
      return
    }
    if (cart.length === 0) {
      setCheckoutError('Cart is empty.')
      return
    }
    setCheckoutError('')
    setCheckoutLoading(true)
    try {
      const createCheckout = httpsCallable(functions, 'createStoreCheckout')
      const { data } = await createCheckout({
        eventId,
        items: cart.map((c) => ({
          productId: c.productId || null,
          serviceId: c.serviceId || null,
          portionId: c.portionId || null,
          quantity: c.quantity,
        })),
        customerEmail: email,
        origin: window.location.origin,
      })
      if (data?.url) {
        window.location.href = data.url
      } else {
        setCheckoutError('Could not start checkout.')
        setCheckoutLoading(false)
      }
    } catch (err) {
      setCheckoutError(getErrorMessage(err, 'Could not start checkout. Please try again.'))
      setCheckoutLoading(false)
    }
  }

  const clearCheckoutParams = useCallback(() => {
    const p = new URLSearchParams(searchParams)
    if (p.has('checkout')) {
      p.delete('checkout')
      setSearchParams(p.toString() ? p : '', { replace: true })
    }
  }, [searchParams, setSearchParams])

  if (loading) {
    return (
      <div style={getPageStyle(event?.storeBackgroundUrl)}>
        <div style={overlayStyle}>
          <div style={{ textAlign: 'center', padding: 48 }}>Loading event store…</div>
        </div>
      </div>
    )
  }

  if (error === 'store_disabled' || error === 'Event not found.' || (!event && error)) {
    return (
      <div style={getPageStyle(event?.storeBackgroundUrl)}>
        <div style={overlayStyle}>
          <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center', padding: 48 }}>
            <h1 style={{ marginBottom: 16 }}>{event?.name || 'Event'}</h1>
            <p style={{ opacity: 0.9, marginBottom: 24 }}>
              {error === 'store_disabled'
                ? 'The event store is not available at this time.'
                : error}
            </p>
            <Link to="/" style={btnPrimary}>Go to Crown Hub</Link>
          </div>
        </div>
      </div>
    )
  }

  const formatPrice = (cents) => '$' + (cents / 100).toFixed(2)

  const showCheckoutSuccess = ['success', 'done'].includes(searchParams.get('checkout') || '')
  const showCheckoutCancelled = searchParams.get('checkout') === 'cancelled'
  const showSignUpCancelled = searchParams.get('signup') === 'cancelled'

  const isDirector = auth.currentUser?.uid === event?.directorId

  const sectionBtn = (key, label, count = null) => {
    const isExpanded = expandedSection === key
    return (
      <button
        key={key}
        type="button"
        onClick={() => setExpandedSection(isExpanded ? null : key)}
        style={{
          ...btnPrimary,
          padding: '10px 16px',
          fontSize: 14,
          background: isExpanded ? '#4c1d95' : 'rgba(255,255,255,0.25)',
          border: '1px solid rgba(255,255,255,0.5)',
          color: '#fff',
        }}
      >
        {label}{count != null && count > 0 ? ` (${count})` : ''}
      </button>
    )
  }

  return (
    <div style={getPageStyle(event?.storeBackgroundUrl)}>
      <style>{`
        @media (max-width: 640px) {
          .store-header { flex-direction: column; align-items: flex-start; gap: 12px; }
          .store-products { grid-template-columns: 1fr; }
          .store-cart-item { flex-direction: column; align-items: flex-start; }
          .store-header h1 { font-size: 1.25rem; }
        }
      `}</style>
      <div style={overlayStyle}>
        <div style={{ maxWidth: 720, margin: '0 auto', width: '100%' }}>
          {processingReturn && (
            <div style={{ ...boxStyle, background: '#e3f2fd', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 24, height: 24, border: '3px solid #1976d2', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              <p style={{ margin: 0, color: '#1565c0', fontWeight: 600 }}>
                {searchParams.get('checkout') === 'success' ? 'Recording your order…' : 'Completing your sign-up…'}
              </p>
            </div>
          )}

          <div className="store-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 4vw, 1.75rem)' }}>{event?.name}</h1>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {cartCount > 0 && (
                <button
                  type="button"
                  onClick={() => setExpandedSection('cart')}
                  style={{
                    background: 'rgba(255,255,255,0.3)',
                    padding: '6px 12px',
                    borderRadius: 8,
                    fontSize: 14,
                    border: '1px solid rgba(255,255,255,0.5)',
                    color: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  Cart: {cartCount} item{cartCount !== 1 ? 's' : ''} — {formatPrice(cartTotal)}
                </button>
              )}
              <Link to="/" style={{ ...btnPrimary, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}>
                Crown Hub
              </Link>
            </div>
          </div>

          {showCheckoutSuccess && (
            <div style={{ ...boxStyle, background: '#e8f5e9', marginBottom: 24 }}>
              <p style={{ margin: 0, color: '#fff', fontWeight: 600 }}>Thank you! Your payment was successful.</p>
              <p style={{ margin: '8px 0 0 0', color: '#fff', fontSize: 14 }}>
                Check your email for your receipt.
                {searchParams.get('tickets') === '1' && ' You will also receive your ticket(s) with QR codes by email.'}
              </p>
              <button type="button" onClick={() => { setCart([]); saveCartToStorage(eventId, []); clearCheckoutParams(); }} style={{ ...btnPrimary, marginTop: 12, padding: '8px 16px' }}>
                Continue shopping
              </button>
            </div>
          )}
          {showCheckoutCancelled && (
            <div style={{ ...boxStyle, background: '#fff3e0', marginBottom: 24 }}>
              <p style={{ margin: 0, color: '#e65100' }}>Checkout was cancelled.</p>
              <button type="button" onClick={clearCheckoutParams} style={{ ...btnPrimary, marginTop: 12, padding: '8px 16px', background: '#666' }}>
                Dismiss
              </button>
            </div>
          )}
          {showSignUpCancelled && (
            <div style={{ ...boxStyle, background: '#fff3e0', marginBottom: 24 }}>
              <p style={{ margin: 0, color: '#e65100' }}>Sign-up was cancelled.</p>
              <button type="button" onClick={() => { const p = new URLSearchParams(searchParams); p.delete('signup'); setSearchParams(p.toString() ? p : '', { replace: true }); }} style={{ ...btnPrimary, marginTop: 12, padding: '8px 16px', background: '#666' }}>
                Dismiss
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            {sectionBtn('event-details', 'Event details')}
            {ticketedPortions.length > 0 && sectionBtn('tickets', 'Tickets', ticketedPortions.length)}
            {products.length > 0 && sectionBtn('merchandise', 'Merchandise', products.length)}
            {services.length > 0 && sectionBtn('services', 'Services', services.length)}
            {cart.length > 0 && sectionBtn('cart', 'Cart', cartCount)}
            {event?.signUpEnabled && sectionBtn('signup', 'Contestant sign-up')}
          </div>

          {expandedSection === 'event-details' && (
            <div style={boxStyle}>
              <h2 style={{ marginTop: 0 }}>Event details</h2>
              <p><strong>Date:</strong> {event?.date || 'TBA'}</p>
              <p><strong>Location:</strong> {event?.location || 'TBA'}</p>
              {event?.schedule && <p><strong>Schedule:</strong><br /><span style={{ whiteSpace: 'pre-wrap' }}>{event.schedule}</span></p>}
            </div>
          )}

          {expandedSection === 'tickets' && ticketedPortions.length > 0 && (
            <div style={boxStyle}>
              <h2 style={{ marginTop: 0 }}>Tickets</h2>
              <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Purchase event tickets. QR codes will be sent to your email.</p>
              {isDirector && (
                <p style={{ marginBottom: 16 }}>
                  <Link
                    to={`/director/event/${eventId}/scanner`}
                    style={{ ...btnPrimary, padding: '10px 20px', fontSize: 14, background: '#1e40af' }}
                  >
                    Open ticket scanner
                  </Link>
                </p>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(200px, 100%), 1fr))', gap: 16 }}>
                {[...ticketedPortions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((p) => (
                  <div key={p.id} style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, border: '1px solid #86efac' }}>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ color: '#166534', fontSize: 14 }}>{formatPrice(p.price ?? 0)}</div>
                    {p.dateTime && <div style={{ fontSize: 12, marginTop: 4, color: 'rgba(255,255,255,0.9)' }}>{new Date(p.dateTime).toLocaleString()}</div>}
                    <button
                      type="button"
                      onClick={() => addTicketToCart(p)}
                      style={{ ...btnPrimary, width: '100%', marginTop: 12, padding: '10px 16px', fontSize: 14, background: '#15803d' }}
                    >
                      Add to cart
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expandedSection === 'merchandise' && products.length > 0 && (
            <div style={boxStyle}>
              <h2 style={{ marginTop: 0 }}>Merchandise</h2>
              <div className="store-products" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(200px, 100%), 1fr))', gap: 16 }}>
                {products.map((p) => (
                  <div key={p.id} style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, color: '#1a1a1a' }}>
                    {p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />}
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ color: '#1a1a1a', fontSize: 14, fontWeight: 600 }}>{formatPrice(p.price ?? 0)}</div>
                    {p.description && <div style={{ fontSize: 13, marginTop: 4, color: '#444' }}>{p.description}</div>}
                    <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => addToCart(p)}
                        style={{ ...btnPrimary, flex: 1, minWidth: 0, padding: '10px 16px', fontSize: 14 }}
                      >
                        Add to cart
                      </button>
                      <ReportButton itemType="listing" itemId={p.id} eventId={eventId} itemLabel={p.name} lightBg />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expandedSection === 'cart' && cart.length > 0 && (
            <div style={boxStyle}>
              <h2 style={{ marginTop: 0 }}>Your cart</h2>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: 16 }}>
                {cart.map((c) => (
                  <li key={cartItemKey(c)} className="store-cart-item" style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span><strong>{c.name}</strong> × {c.quantity} — {formatPrice((c.price || 0) * (c.quantity || 0))}</span>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={c.quantity}
                        onChange={(e) => updateCartQuantity(c, parseInt(e.target.value, 10) || 1)}
                        style={{ width: 50, padding: '6px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                      />
                      <button type="button" onClick={() => removeFromCart(c)} style={{ padding: '6px 10px', background: '#c00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
              <p style={{ marginBottom: 12, fontWeight: 600 }}>Total: {formatPrice(cartTotal)}</p>
              <form onSubmit={handleCheckout} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input type="email" name="customerEmail" placeholder="Your email" required style={{ width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }} />
                {checkoutError && <p style={{ margin: 0, color: '#c00', fontSize: 14 }}>{checkoutError}</p>}
                <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
                  By completing checkout, you agree to our{' '}
                  <Link to="/refund" style={{ color: '#e5c76b', textDecoration: 'underline' }}>Refund Policy</Link>.
                </p>
                <button type="submit" disabled={checkoutLoading} style={{ ...btnPrimary, padding: '12px 24px' }}>
                  {checkoutLoading ? 'Redirecting to checkout…' : 'Proceed to checkout'}
                </button>
              </form>
            </div>
          )}

          {expandedSection === 'services' && services.length > 0 && (
            <div style={boxStyle}>
              <h2 style={{ marginTop: 0 }}>Services</h2>
              <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Director-defined services (e.g. headshots, coaching).</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
                {services.map((s) => (
                  <div key={s.id} style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, color: '#1a1a1a' }}>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ color: '#1a1a1a', fontSize: 14, fontWeight: 600 }}>{formatPrice(s.price ?? 0)}</div>
                    {s.description && <div style={{ fontSize: 13, marginTop: 4, color: '#444' }}>{s.description}</div>}
                    <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => addServiceToCart(s)}
                        style={{ ...btnPrimary, flex: 1, minWidth: 0, padding: '10px 16px', fontSize: 14 }}
                      >
                        Add to cart
                      </button>
                      <ReportButton itemType="listing" itemId={s.id} eventId={eventId} itemLabel={s.name} lightBg />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expandedSection === 'signup' && event?.signUpEnabled && (
            <ContestantSignUp
              eventId={eventId}
              eventName={event?.name}
              divisions={divisions}
              areas={areas}
              signUpFeeCents={event?.signUpFeeCents ?? 0}
              formatPrice={formatPrice}
              signUpSuccess={signUpSuccess}
              signUpError={signUpError}
              onSuccess={() => setSignUpSuccess(false)}
              onDismissError={() => setSignUpError('')}
              onError={(err) => setSignUpError(getErrorMessage(err, 'Could not start sign-up. Please try again.'))}
              registrationEnabled={!!event?.registrationEnabled}
              registrationMandatoryPrices={event?.registrationMandatoryPrices ?? {}}
              registrationOptionals={event?.registrationOptionals ?? []}
            />
          )}

          {products.length === 0 && services.length === 0 && ticketedPortions.length === 0 && !event?.signUpEnabled && (
            <div style={{ ...boxStyle, background: 'rgba(255,255,255,0.8)', color: 'rgba(255,255,255,0.9)', textAlign: 'center' }}>
              <p style={{ margin: 0 }}>The director has not added tickets, merchandise, or services yet. Check back later.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
