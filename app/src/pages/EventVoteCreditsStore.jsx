import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { auth, db, functions, httpsCallable } from '../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { cardGlass } from '../theme'

// Per-event vote credit products (same pricing structure)
const VOTE_CREDIT_PRODUCTS = [
  { id: 'p50', name: '50 Voting Credits', credits: 50, priceCents: 1799 },
  { id: 'p100', name: '100 Voting Credits', credits: 100, priceCents: 2999 },
  { id: 'p500', name: '500 Voting Credits', credits: 500, priceCents: 5999 },
  { id: 'p1000', name: '1000 Voting Credits', credits: 1000, priceCents: 7999 },
  { id: 'p2500', name: '2500 Voting Credits', credits: 2500, priceCents: 9999 },
]

const EXPIRATION_TERMS = 'Credits are valid only for this event. Unused credits expire when the director closes the event and cannot be refunded or transferred.'

export default function EventVoteCreditsStore() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [cart, setCart] = useState([])
  const [justAddedProductId, setJustAddedProductId] = useState(null)
  const [eventCredits, setEventCredits] = useState(0)
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoError, setPromoError] = useState('')
  const [promoDiscount, setPromoDiscount] = useState(null) // { discountCents, valid }

  const cartTotalCents = cart.reduce((s, i) => s + i.priceCents * i.qty, 0)
  const cartCredits = cart.reduce((s, i) => s + i.credits * i.qty, 0)
  const discountCents = promoDiscount?.valid ? promoDiscount.discountCents : 0
  const finalCents = Math.max(0, cartTotalCents - discountCents)

  useEffect(() => {
    if (!eventId || !auth.currentUser?.uid) return
    async function load() {
      try {
        const [eventSnap, creditsSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDoc(doc(db, 'users', auth.currentUser.uid, 'eventCredits', eventId)),
        ])
        if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        setEventCredits(creditsSnap.exists ? (creditsSnap.data().credits || 0) : 0)
      } catch (e) {
        setMessage(e.message || 'Could not load.')
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    if (params.get('checkout') === 'success' && sessionId && auth.currentUser?.uid) {
      setMessage('')
      ;(async () => {
        try {
          const complete = httpsCallable(functions, 'completeEventVoteCreditsCheckout')
          await complete({ sessionId })
          const snap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'eventCredits', eventId))
          setEventCredits(snap.exists ? (snap.data().credits || 0) : 0)
        } catch (err) {
          setMessage(err.message || 'Could not add credits.')
        }
        setCheckoutSuccess(true)
      })()
    }
  }, [eventId])

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((p) => p.productId === product.id)
      if (existing) {
        return prev.map((p) =>
          p.productId === product.id ? { ...p, qty: p.qty + 1 } : p
        )
      }
      return [...prev, { productId: product.id, name: product.name, credits: product.credits, priceCents: product.priceCents, qty: 1 }]
    })
    setJustAddedProductId(product.id)
    setTimeout(() => setJustAddedProductId(null), 1500)
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((p) => p.productId !== productId))
  }

  function updateCartQty(productId, qty) {
    if (qty < 1) {
      setCart((prev) => prev.filter((p) => p.productId !== productId))
      return
    }
    setCart((prev) => prev.map((p) => (p.productId === productId ? { ...p, qty } : p)))
  }

  async function validatePromo() {
    const code = (promoCode || '').trim()
    setPromoError('')
    setPromoDiscount(null)
    if (!code || !eventId || cartTotalCents < 1) return
    try {
      const validate = httpsCallable(functions, 'validateEventPromoCode')
      const { data } = await validate({ eventId, code, cartTotalCents })
      if (data?.valid && data?.discountCents > 0) {
        setPromoDiscount({ discountCents: data.discountCents, valid: true })
      } else {
        setPromoError(data?.error || 'Invalid or expired code.')
      }
    } catch (e) {
      setPromoError(e.message || 'Could not validate code.')
    }
  }

  useEffect(() => {
    if (!promoCode?.trim()) setPromoDiscount(null)
  }, [promoCode, cartTotalCents])

  async function handleCheckout() {
    if (cart.length === 0) {
      setMessage('Your cart is empty.')
      return
    }
    if (!event?.votingEnabled) {
      setMessage('Voting is not enabled for this event.')
      return
    }
    setCheckoutLoading(true)
    setMessage('')
    try {
      const createCheckout = httpsCallable(functions, 'createEventVoteCreditsCheckout')
      const { data } = await createCheckout({
        eventId,
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          credits: i.credits,
          priceCents: i.priceCents,
          quantity: i.qty,
        })),
        customerEmail: auth.currentUser?.email || '',
        origin: window.location.origin,
        promoCode: (promoCode || '').trim() || undefined,
      })
      if (data?.url) {
        window.location.href = data.url
      } else {
        setMessage('Could not start checkout.')
        setCheckoutLoading(false)
      }
    } catch (err) {
      setMessage(err.message || 'Checkout failed.')
      setCheckoutLoading(false)
    }
  }

  const btnStyle = {
    padding: '10px 20px',
    background: '#e5c76b',
    color: '#1a1428',
    border: '2px solid #a67c00',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 16,
    fontWeight: 600,
  }

  if (loading && !event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (!event.votingEnabled) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
        <h1 style={{ marginBottom: 16 }}>Voting not enabled</h1>
        <p style={{ marginBottom: 24 }}>The director has not enabled audience voting for this event.</p>
        <button onClick={() => navigate(`/user/event/${eventId}`)} style={btnStyle}>
          ← Back to event
        </button>
      </div>
    )
  }

  if (checkoutSuccess) {
    return (
      <div style={{ padding: 48, maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ color: '#90EE90', marginBottom: 16 }}>Thank you!</h1>
        <p style={{ color: '#fff', marginBottom: 16 }}>Your vote credits have been added to your account for this event.</p>
        {eventCredits > 0 && (
          <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>
            Your balance for this event: <strong>{eventCredits} credits</strong>
          </p>
        )}
        <button onClick={() => navigate(`/user/event/${eventId}/score`)} style={btnStyle}>
          Back to voting
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 24, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => navigate(`/user/event/${eventId}/score`)} style={{ ...btnStyle, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}>
          ← Back to voting
        </button>
      </div>

      <h1 style={{ color: '#fff', marginBottom: 8 }}>Buy credits for {event.name}</h1>

      {/* Expiration disclaimer - prominent before purchase */}
      <div style={{ ...cardGlass, padding: 16, marginBottom: 20, borderRadius: 12, border: '2px solid #e5c76b', background: 'rgba(229,199,107,0.2)' }}>
        <strong style={{ color: '#e5c76b', display: 'block', marginBottom: 8, fontSize: 16 }}>Important — Expiration terms</strong>
        <p style={{ color: '#fff', margin: 0, fontSize: 15, lineHeight: 1.6 }}>
          {EXPIRATION_TERMS}
        </p>
      </div>

      <div style={{ ...cardGlass, padding: 14, marginBottom: 16, borderRadius: 12, borderLeft: '6px solid #e5c76b', background: 'rgba(229,199,107,0.15)' }}>
        <p style={{ color: '#fff', margin: 0, fontSize: 15, lineHeight: 1.5 }}>
          This purchase supports the contestant and event. Credits have no cash value and do not guarantee contest results. Support Credits are non-refundable once issued.
        </p>
      </div>

      <div style={{ ...cardGlass, padding: 16, marginBottom: 24, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <span style={{ color: '#fff' }}>
          <strong>Your credits for this event:</strong> {eventCredits}
        </span>
      </div>

      <h2 style={{ color: '#fff', fontSize: 18, marginBottom: 16 }}>Credit packs</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
        {VOTE_CREDIT_PRODUCTS.map((p) => (
          <div key={p.id} style={{ ...cardGlass, padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: '#fff' }}>{p.name}</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>${(p.priceCents / 100).toFixed(2)}</p>
            </div>
            <button
              onClick={() => addToCart(p)}
              style={{ ...btnStyle, ...(justAddedProductId === p.id ? { background: '#22c55e', borderColor: '#15803d', color: '#fff' } : {}) }}
            >
              Add to cart
            </button>
          </div>
        ))}
      </div>

      <h2 style={{ color: '#fff', fontSize: 18, marginBottom: 16 }}>Cart</h2>
      {cart.length === 0 ? (
        <div style={{ ...cardGlass, padding: 24, borderRadius: 12 }}>
          <p style={{ color: 'rgba(255,255,255,0.8)', margin: 0 }}>Your cart is empty.</p>
        </div>
      ) : (
        <>
          <div style={{ ...cardGlass, padding: 16, marginBottom: 16, borderRadius: 12 }}>
            {cart.map((i) => (
              <div key={i.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.15)' }}>
                <span style={{ color: '#fff' }}>{i.name} × {i.qty}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button onClick={() => updateCartQty(i.productId, i.qty - 1)} style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>−</button>
                  <span style={{ color: '#fff', minWidth: 24, textAlign: 'center' }}>{i.qty}</span>
                  <button onClick={() => updateCartQty(i.productId, i.qty + 1)} style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>+</button>
                  <button onClick={() => removeFromCart(i.productId)} style={{ padding: '4px 8px', background: 'rgba(200,80,80,0.5)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', marginLeft: 8 }}>Remove</button>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                <input
                  type="text"
                  placeholder="Promo code"
                  value={promoCode}
                  onChange={(e) => { setPromoCode(e.target.value); setPromoError(''); setPromoDiscount(null); }}
                  style={{ padding: '8px 12px', fontSize: 14, border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, background: 'rgba(0,0,0,0.2)', color: '#fff', minWidth: 140 }}
                />
                <button
                  type="button"
                  onClick={validatePromo}
                  style={{ ...btnStyle, padding: '8px 16px', fontSize: 14 }}
                >
                  Apply
                </button>
              </div>
              {promoError && <p style={{ margin: '0 0 8px 0', fontSize: 13, color: '#e57373' }}>{promoError}</p>}
              {promoDiscount?.valid && <p style={{ margin: '0 0 8px 0', fontSize: 13, color: '#81c784' }}>−${(discountCents / 100).toFixed(2)} discount applied</p>}
              <strong style={{ color: '#fff' }}>
                Total: {cartCredits} credits — ${(finalCents / 100).toFixed(2)}
                {discountCents > 0 && <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', textDecoration: 'line-through', marginLeft: 8 }}>${(cartTotalCents / 100).toFixed(2)}</span>}
              </strong>
            </div>
            <p style={{ margin: '12px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.85)', fontStyle: 'italic' }}>{EXPIRATION_TERMS}</p>
          </div>
          {message && <p style={{ color: '#f88', marginBottom: 16 }}>{message}</p>}
          <button onClick={handleCheckout} disabled={checkoutLoading} style={{ ...btnStyle, width: '100%', padding: 14 }}>
            {checkoutLoading ? 'Processing…' : 'Checkout'}
          </button>
        </>
      )}
    </div>
  )
}
