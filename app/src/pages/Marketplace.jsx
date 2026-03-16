import { useNavigate } from 'react-router-dom'
import { auth } from '../firebase'
import { cardGlass, gold, goldLight, goldDark, fontSerif } from '../theme'
import { MARKETPLACE_CATEGORIES } from '../lib/marketplaceCategories'
import { useCart } from '../context/CartContext'

const BAG_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

const CART_SVG = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
)

const STORE_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const USER_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

const buttonBase = {
  width: 160,
  minHeight: 150,
  padding: 20,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  border: '1px solid rgba(255,255,255,0.4)',
  borderRadius: 16,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  cursor: 'pointer',
  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
}

export default function Marketplace() {
  const navigate = useNavigate()
  const userId = auth.currentUser?.uid
  const { cartCount } = useCart()

  return (
    <div style={{ maxWidth: 800, width: '100%' }}>
      <button
        onClick={() => navigate('/user')}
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
        ← Home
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
          gap: 8,
          padding: '8px 16px',
          background: 'rgba(255,255,255,0.2)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.5)',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 14,
        }}
      >
        {CART_SVG}
        Cart
        {cartCount > 0 && (
          <span style={{
            background: gold,
            color: '#1a1428',
            borderRadius: 10,
            minWidth: 20,
            height: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 700,
          }}
          >
            {cartCount}
          </span>
        )}
      </button>

      {/* Hero */}
      <div style={{ padding: 24, paddingTop: 80, textAlign: 'center' }}>
        <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 'clamp(28px, 6vw, 38px)', color: '#fff', fontWeight: 700 }}>
          Pageant Marketplace
        </h1>
        <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.95)', fontSize: 16 }}>
          Event stores, vendor profiles, and user listings for pageant items.
        </p>
        {userId && (
          <button
            type="button"
            onClick={() => navigate(`/user/profile/${userId}/store`)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '14px 28px',
              background: goldLight,
              border: `2px solid ${goldDark}`,
              borderRadius: 16,
              color: '#000',
              fontSize: 16,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            {BAG_SVG}
            Manage My Store
          </button>
        )}
      </div>

      {/* Square glitter buttons — match User landing format */}
      <div style={{ padding: '0 28px 40px', maxWidth: 640, margin: '0 auto' }}>
        <div style={{ ...cardGlass, padding: 28, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }}>
          <h2 style={{ fontSize: 17, color: goldLight, margin: '0 0 20px', fontWeight: 700 }}>Browse Store Feeds</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              onClick={() => navigate('/user/marketplace/events')}
              style={{ ...buttonBase, backgroundImage: 'url(/card-judge-glitter.png)', color: '#1a1a2e' }}
            >
              {BAG_SVG}
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', color: '#1a1a2e' }}>Event Stores</span>
            </button>
            <button
              onClick={() => navigate('/user/marketplace/vendors')}
              style={{ ...buttonBase, backgroundImage: 'url(/card-fan-glitter.png)', color: '#fff' }}
            >
              {STORE_SVG}
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>Vendor Stores</span>
            </button>
            <button
              onClick={() => navigate('/user/marketplace/user-stores')}
              style={{ ...buttonBase, backgroundImage: 'url(/card-social-glitter.png)', color: '#1a1a2e' }}
            >
              <span style={{ color: '#1a1a2e', display: 'flex' }}>{USER_SVG}</span>
              <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'center', color: '#1a1a2e' }}>User Stores</span>
            </button>
          </div>

          <h2 style={{ fontSize: 17, color: goldLight, margin: '24px 0 16px', fontWeight: 700 }}>Categories</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {MARKETPLACE_CATEGORIES.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => navigate(`/user/marketplace/user-stores?category=${cat.slug}`)}
                style={{
                  padding: '10px 16px',
                  backgroundImage: 'url(/card-gold-glitter.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  border: '1px solid rgba(255,255,255,0.4)',
                  borderRadius: 10,
                  color: '#000',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
