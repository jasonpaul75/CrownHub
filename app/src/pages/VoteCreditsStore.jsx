import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { auth, db, functions, httpsCallable } from '../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { cardGlass } from '../theme'

// Vote credit products (match Stripe product catalog)
const VOTE_CREDIT_PRODUCTS = [
  { id: 'p50', name: '50 Voting Credits', credits: 50, priceCents: 1799 },
  { id: 'p100', name: '100 Voting Credits', credits: 100, priceCents: 2999 },
  { id: 'p500', name: '500 Voting Credits', credits: 500, priceCents: 5999 },
  { id: 'p1000', name: '1000 Voting Credits', credits: 1000, priceCents: 7999 },
  { id: 'p2500', name: '2500 Voting Credits', credits: 2500, priceCents: 9999 },
]

export default function VoteCreditsStore() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = searchParams.get('returnTo')
  const [cart, setCart] = useState([]) // [{ productId, name, credits, priceCents, qty }]
  const [justAddedProductId, setJustAddedProductId] = useState(null)
  const [voteCredits, setVoteCredits] = useState(0)
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [message, setMessage] = useState('')

  const cartTotalCents = cart.reduce((s, i) => s + i.priceCents * i.qty, 0)
  const cartCredits = cart.reduce((s, i) => s + i.credits * i.qty, 0)

  useEffect(() => {
    if (!auth.currentUser?.uid) return
    getDoc(doc(db, 'users', auth.currentUser.uid)).then((snap) => {
      setVoteCredits(snap.exists ? (snap.data().voteCredits || 0) : 0)
      setLoading(false)
    })
  }, [])

  const handleSuccessRedirect = searchParams.get('checkout') === 'success'
  const sessionId = searchParams.get('session_id')
  const [completingCheckout, setCompletingCheckout] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [reconciling, setReconciling] = useState(false)

  async function refreshBalance() {
    if (!auth.currentUser?.uid) return
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid))
    if (snap.exists) setVoteCredits(snap.data().voteCredits || 0)
  }

  useEffect(() => {
    if (!handleSuccessRedirect || !auth.currentUser?.uid) return

    const run = async () => {
      setCheckoutError('')
      if (sessionId) {
        setCompletingCheckout(true)
        try {
          const complete = httpsCallable(functions, 'completeVoteCreditsCheckout')
          await complete({ sessionId })
          await refreshBalance()
          if (returnTo) {
            navigate(`/user/event/${returnTo}/score`)
            return
          }
        } catch (err) {
          console.error('completeVoteCreditsCheckout error:', err)
          setCheckoutError(err.message || 'Could not add credits. Try "Sync my purchase" below.')
          await refreshBalance()
        }
        setCompletingCheckout(false)
      } else {
        await refreshBalance()
      }
    }
    run()
  }, [handleSuccessRedirect, sessionId, returnTo, navigate])

  // Fallback: when returnTo exists but no session_id (e.g. webhook applied credits), redirect after delay
  useEffect(() => {
    if (!handleSuccessRedirect || !returnTo || sessionId) return
    const t = setTimeout(() => navigate(`/user/event/${returnTo}/score`), 2500)
    return () => clearTimeout(t)
  }, [handleSuccessRedirect, returnTo, sessionId, navigate])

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
  }

  useEffect(() => {
    if (!justAddedProductId) return
    const t = setTimeout(() => setJustAddedProductId(null), 1500)
    return () => clearTimeout(t)
  }, [justAddedProductId])

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((p) => p.productId !== productId))
  }

  function updateCartQty(productId, qty) {
    if (qty < 1) {
      setCart((prev) => prev.filter((p) => p.productId !== productId))
      return
    }
    setCart((prev) =>
      prev.map((p) => (p.productId === productId ? { ...p, qty } : p))
    )
  }

  async function handleCheckout() {
    if (cart.length === 0) {
      setMessage('Your cart is empty.')
      return
    }
    setCheckoutLoading(true)
    setMessage('')
    try {
      const createCheckout = httpsCallable(functions, 'createVoteCreditsCheckout')
      const { data } = await createCheckout({
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          credits: i.credits,
          priceCents: i.priceCents,
          quantity: i.qty,
        })),
        customerEmail: auth.currentUser?.email || '',
        origin: window.location.origin,
        returnTo: returnTo || null,
      })
      if (data?.url) {
        window.location.href = data.url
      } else {
        setMessage('Could not start checkout.')
      }
    } catch (err) {
      setMessage(err.message || 'Checkout failed.')
    }
    setCheckoutLoading(false)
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

  async function refreshBalance() {
    if (!auth.currentUser?.uid) return
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid))
    if (snap.exists) setVoteCredits(snap.data().voteCredits || 0)
  }

  async function syncPurchase() {
    if (!auth.currentUser?.uid) return
    setReconciling(true)
    setMessage('')
    try {
      const reconcile = httpsCallable(functions, 'reconcileVoteCredits')
      const { data } = await reconcile({})
      await refreshBalance()
      const added = data?.creditsAdded ?? 0
      if (added > 0) {
        setMessage(`Added ${added} credits from your recent purchase.`)
      } else {
        setMessage(data?.message || 'No unprocessed purchases found. If you just paid, wait a moment and try again.')
      }
    } catch (err) {
      setMessage(err.message || 'Could not sync purchase.')
    }
    setReconciling(false)
  }

  if (handleSuccessRedirect) {
    return (
      <div style={{ padding: 48, maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ color: '#90EE90', marginBottom: 16 }}>Thank you!</h1>
        <p style={{ color: '#fff', marginBottom: 16 }}>
          Your vote credits have been added to your account.
        </p>
        {voteCredits > 0 && (
          <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>
            Your balance: <strong>{voteCredits} credits</strong>
          </p>
        )}
        {checkoutError && (
          <p style={{ color: '#f88', marginBottom: 16 }}>{checkoutError}</p>
        )}
        {returnTo && completingCheckout && !checkoutError && (
          <p style={{ color: '#e5c76b', marginBottom: 16 }}>Redirecting to voting…</p>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <button
            onClick={() =>
              returnTo ? navigate(`/user/event/${returnTo}/score`) : navigate('/user')
            }
            style={btnStyle}
          >
            {returnTo ? 'Back to Voting' : 'Back to Home'}
          </button>
          {checkoutError && (
            <button onClick={syncPurchase} style={{ ...btnStyle, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}>
              Sync my purchase
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 24, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          onClick={() =>
            returnTo ? navigate(`/user/event/${returnTo}/score`) : navigate('/user')
          }
          style={{ ...btnStyle, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}
        >
          ← Back
        </button>
      </div>

      <h1 style={{ color: '#fff', marginBottom: 8 }}>Vote Credits</h1>
      <div style={{ ...cardGlass, padding: 14, marginBottom: 16, borderRadius: 12, borderLeft: '6px solid #e5c76b', background: 'rgba(229,199,107,0.15)', border: '1px solid rgba(229,199,107,0.4)' }}>
        <p style={{ color: '#fff', margin: 0, fontSize: 15, fontWeight: 500, lineHeight: 1.5 }}>
          This purchase supports the contestant and event. Credits have no cash value and do not guarantee contest results.
        </p>
        <p style={{ color: '#fff', margin: '12px 0 0 0', fontSize: 15, fontWeight: 500, lineHeight: 1.5 }}>
          Support Credits are digital promotional items that allow users to support contestants in Viewer Choice competitions. Credits are non-refundable once issued.
        </p>
      </div>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>
        Purchase additional votes to support your favorite contestants. Your credit balance is valid across all events.
      </p>

      <div style={{ ...cardGlass, padding: 20, marginBottom: 24, borderRadius: 12, borderLeft: '6px solid #e5c76b', background: 'rgba(229,199,107,0.2)' }}>
        <strong style={{ color: '#e5c76b', display: 'block', marginBottom: 12, fontSize: 16 }}>Important — Credits not showing after purchase?</strong>
        <p style={{ color: 'rgba(255,255,255,0.95)', margin: '0 0 12px 0', fontSize: 14, lineHeight: 1.6 }}>
          After paying, you may be redirected to the home page instead of here. Your purchase is complete and your credits are safe.
        </p>
        <p style={{ color: 'rgba(255,255,255,0.95)', margin: 0, fontSize: 14, lineHeight: 1.6 }}>
          <strong>To add your credits to your account:</strong>
        </p>
        <ol style={{ margin: '8px 0 0 0', paddingLeft: 20, color: 'rgba(255,255,255,0.95)', fontSize: 14, lineHeight: 1.8 }}>
          <li>Return to this <strong>Vote Credits</strong> page (from the menu or by navigating back)</li>
          <li>Click <strong>Sync my purchase</strong> (below your balance)</li>
        </ol>
        <p style={{ color: 'rgba(255,255,255,0.9)', margin: '12px 0 0 0', fontSize: 13, fontStyle: 'italic' }}>
          You received your credits — they just need to be synced to appear. If your balance doesn&apos;t update right away, don&apos;t worry; your purchase is recorded and syncing will add them.
        </p>
      </div>

      {!loading && (
        <div style={{ ...cardGlass, padding: 16, marginBottom: 24, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ color: '#fff' }}>
            <strong>Your credit balance:</strong> {voteCredits} credits
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={refreshBalance}
              style={{ ...btnStyle, padding: '8px 16px', fontSize: 14, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}
            >
              Refresh
            </button>
            <button
              onClick={syncPurchase}
              disabled={reconciling}
              style={{ ...btnStyle, padding: '8px 16px', fontSize: 14, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)' }}
            >
              {reconciling ? 'Syncing…' : 'Sync my purchase'}
            </button>
          </div>
        </div>
      )}
      {message && (
        <p style={{ color: message.includes('Added') ? '#90EE90' : message.includes('No unprocessed') ? 'rgba(255,255,255,0.9)' : '#f88', marginBottom: 16 }}>{message}</p>
      )}

      <h2 style={{ color: '#fff', fontSize: 18, marginBottom: 16 }}>Products</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
        {VOTE_CREDIT_PRODUCTS.map((p) => (
          <div
            key={p.id}
            style={{
              ...cardGlass,
              padding: 16,
              borderRadius: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <strong style={{ color: '#fff' }}>{p.name}</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                ${(p.priceCents / 100).toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => addToCart(p)}
              style={{
                ...btnStyle,
                ...(justAddedProductId === p.id
                  ? { background: '#22c55e', borderColor: '#15803d', color: '#fff' }
                  : {}),
              }}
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
              <div
                key={i.productId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.15)',
                }}
              >
                <span style={{ color: '#fff' }}>{i.name} × {i.qty}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => updateCartQty(i.productId, i.qty - 1)}
                    style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                  >
                    −
                  </button>
                  <span style={{ color: '#fff', minWidth: 24, textAlign: 'center' }}>{i.qty}</span>
                  <button
                    onClick={() => updateCartQty(i.productId, i.qty + 1)}
                    style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                  >
                    +
                  </button>
                  <button
                    onClick={() => removeFromCart(i.productId)}
                    style={{ padding: '4px 8px', background: 'rgba(200,80,80,0.5)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', marginLeft: 8 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
              <strong style={{ color: '#fff' }}>
                Total: {cartCredits} credits — ${(cartTotalCents / 100).toFixed(2)}
              </strong>
            </div>
            <p style={{ margin: '12px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.85)', fontStyle: 'italic' }}>
              This purchase supports the contestant and event. Credits have no cash value and do not guarantee contest results. Support Credits are digital promotional items that allow users to support contestants in Viewer Choice competitions. Credits are non-refundable once issued.
            </p>
          </div>
          {message && (
            <p style={{ color: '#f88', marginBottom: 16 }}>{message}</p>
          )}
          <button
            onClick={handleCheckout}
            disabled={checkoutLoading}
            style={{ ...btnStyle, width: '100%', padding: 14 }}
          >
            {checkoutLoading ? 'Processing…' : 'Checkout'}
          </button>
        </>
      )}
    </div>
  )
}
