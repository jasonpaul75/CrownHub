import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import { auth, functions, httpsCallable } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'
import { useCart } from '../context/CartContext'
import { calculateSellerBreakdown, calculateFeeBreakdown, FEE_DISCLOSURE } from '../lib/marketplaceFees'

export default function MarketplaceCheckout() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { cart, bySeller, cartTotalCents, cartCount, clearCart } = useCart()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (auth.currentUser?.email) setEmail(auth.currentUser.email)
  }, [])

  // Handle success redirect from Stripe
  const sessionId = searchParams.get('session_id')
  const isSuccess = searchParams.get('checkout') === 'success'
  useEffect(() => {
    if (sessionId && isSuccess) {
      clearCart()
    }
  }, [sessionId, isSuccess, clearCart])

  if (cartCount === 0 && !sessionId) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48 }}>
        <h1 style={{ margin: '0 0 16px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Checkout</h1>
        <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.9)' }}>Your cart is empty.</p>
        <button
          onClick={() => navigate('/user/marketplace')}
          style={{
            padding: '12px 24px',
            background: gold,
            color: '#1a1428',
            border: 'none',
            borderRadius: 12,
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Browse Marketplace
        </button>
      </div>
    )
  }

  if (sessionId && isSuccess) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48 }}>
        <h1 style={{ margin: '0 0 16px', fontFamily: fontSerif, fontSize: 26, color: '#90EE90' }}>Thank you!</h1>
        <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.9)' }}>Your payment was successful. Each seller will receive their share.</p>
        <button
          onClick={() => navigate('/user/marketplace')}
          style={{
            padding: '12px 24px',
            background: gold,
            color: '#1a1428',
            border: 'none',
            borderRadius: 12,
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Back to Marketplace
        </button>
      </div>
    )
  }

  async function handleCheckout() {
    if (!email || !email.includes('@')) {
      setError('Enter your email address.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const createCheckout = httpsCallable(functions, 'createMarketplaceCheckout')
      const { data } = await createCheckout({
        items: cart,
        customerEmail: email.trim(),
        origin: window.location.origin,
      })
      if (data?.url) {
        window.location.href = data.url
      } else {
        setError('Could not start checkout.')
      }
    } catch (err) {
      setError(err.message || err?.code || 'Checkout failed.')
    }
    setLoading(false)
  }

  const sellerBreakdown = calculateSellerBreakdown(bySeller)
  const { chargeCents } = calculateFeeBreakdown(cart.map((i) => ({ priceCents: i.priceCents, shippingCents: i.shippingCents })))
  const totalDollars = (chargeCents / 100).toFixed(2)

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <button
        onClick={() => navigate('/user/marketplace/cart')}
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
        ← Cart
      </button>

      <div style={{ padding: 24, paddingTop: 60 }}>
        <h1 style={{ margin: '0 0 24px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Checkout</h1>
        <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
          Net payout to each seller (after 10% fee):
        </p>
        {sellerBreakdown.map((group) => {
          const sellerNetDollars = (group.netCents / 100).toFixed(2)
          const sellerBaseDollars = (group.baseCents / 100).toFixed(2)
          return (
            <div key={group.sellerId} style={{ ...cardGlass, padding: 16, borderRadius: 12, marginBottom: 12, border: '1px solid rgba(201,162,39,0.25)' }}>
              <p style={{ margin: 0, fontSize: 15, color: goldLight }}>
                @{group.sellerUsername || 'Seller'}: <strong>${sellerNetDollars}</strong> net
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginLeft: 8 }}>(of ${sellerBaseDollars} before fee)</span>
              </p>
            </div>
          )
        })}
        <p style={{ margin: '0 0 16px', fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{FEE_DISCLOSURE}</p>
        <div style={{ marginTop: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Email for receipt</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            style={{
              width: '100%',
              maxWidth: 320,
              padding: 12,
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(0,0,0,0.3)',
              color: '#fff',
              fontSize: 16,
              boxSizing: 'border-box',
            }}
          />
        </div>
        {error && <p style={{ margin: '16px 0 0', color: '#ff9c9c', fontSize: 14 }}>{error}</p>}
        <button
          type="button"
          onClick={handleCheckout}
          disabled={loading}
          style={{
            marginTop: 24,
            width: '100%',
            maxWidth: 320,
            padding: '16px 24px',
            background: loading ? 'rgba(201,162,39,0.5)' : gold,
            color: '#1a1428',
            border: 'none',
            borderRadius: 12,
            fontSize: 18,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Starting checkout…' : `Pay $${totalDollars}`}
        </button>
      </div>
    </div>
  )
}
