import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'
import { useCart } from '../context/CartContext'
import { calculateSellerBreakdown, calculateFeeBreakdown, FEE_DISCLOSURE } from '../lib/marketplaceFees'

export default function MarketplaceCart() {
  const navigate = useNavigate()
  const { cart, bySeller, removeFromCart, cartCount, updateCartQuantity } = useCart()

  if (cartCount === 0) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48 }}>
        <h1 style={{ margin: '0 0 16px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Your Cart</h1>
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

  const sellerBreakdown = calculateSellerBreakdown(bySeller)
  const { chargeCents, baseCents } = calculateFeeBreakdown(cart.map((i) => ({ priceCents: i.priceCents, shippingCents: i.shippingCents, quantity: i.quantity || 1 })))
  const totalDollars = (chargeCents / 100).toFixed(2)
  const baseDollars = (baseCents / 100).toFixed(2)

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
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

      <div style={{ padding: 24, paddingTop: 60 }}>
        <h1 style={{ margin: '0 0 24px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Your Cart</h1>

        {sellerBreakdown.map((group) => {
          const sellerBaseDollars = (group.baseCents / 100).toFixed(2)
          const sellerNetDollars = (group.netCents / 100).toFixed(2)
          return (
            <div key={group.sellerId} style={{ ...cardGlass, padding: 20, borderRadius: 16, marginBottom: 16, border: '1px solid rgba(201,162,39,0.25)' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 16, color: goldLight }}>
                Sold by @{group.sellerUsername || 'Seller'}
              </h2>
              {group.items.map((it) => (
                <div
                  key={`${it.sellerId}-${it.itemId}`}
                  style={{
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  {it.photoUrl ? (
                    <img src={it.photoUrl} alt={it.name} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                  ) : (
                    <div style={{ width: 56, height: 56, background: 'rgba(201,162,39,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: gold }}>—</div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link to={`/user/marketplace/item/${it.sellerId}/${it.itemId}`} style={{ color: goldLight, fontWeight: 600, textDecoration: 'none' }}>{it.name}</Link>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: gold }}>
                      ${((it.priceCents || 0) / 100).toFixed(2)}
                      {(it.quantity || 1) > 1 && <span style={{ color: 'rgba(255,255,255,0.8)', marginLeft: 4 }}>× {it.quantity}</span>}
                      {(it.shippingCents || 0) > 0 && <span style={{ color: 'rgba(255,255,255,0.8)', marginLeft: 4 }}>+ ${(((it.shippingCents || 0) * (it.quantity || 1)) / 100).toFixed(2)} ship</span>}
                    </p>
                  </div>
                  {(it.quantity || 1) > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button type="button" onClick={() => updateCartQuantity(it.sellerId, it.itemId, Math.max(1, (it.quantity || 1) - 1))} style={{ width: 44, height: 44, minWidth: 44, minHeight: 44, padding: 0, fontSize: 18, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer' }} aria-label="Decrease quantity">−</button>
                      <span style={{ minWidth: 28, textAlign: 'center', fontSize: 14, color: '#fff' }}>{it.quantity || 1}</span>
                      <button type="button" onClick={() => updateCartQuantity(it.sellerId, it.itemId, (it.quantity || 1) + 1)} style={{ width: 44, height: 44, minWidth: 44, minHeight: 44, padding: 0, fontSize: 18, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer' }} aria-label="Increase quantity">+</button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFromCart(it.sellerId, it.itemId)}
                    style={{
                      padding: '6px 12px',
                      background: 'rgba(255,120,120,0.3)',
                      color: '#ff9c9c',
                      border: '1px solid rgba(255,120,120,0.5)',
                      borderRadius: 8,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <p style={{ margin: '12px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                Subtotal (item + shipping): ${sellerBaseDollars} · Seller receives: ${sellerNetDollars}
              </p>
            </div>
          )
        })}

        <div style={{ ...cardGlass, padding: 20, borderRadius: 16, marginTop: 16, border: '1px solid rgba(201,162,39,0.4)' }}>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>Subtotal (item + shipping): ${baseDollars}</p>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>+ payment processing (~2.9%) included</p>
          <p style={{ margin: '0 0 16px', fontSize: 18, color: goldLight, fontWeight: 700 }}>Total: ${totalDollars}</p>
          <p style={{ margin: '0 0 16px', fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
            {FEE_DISCLOSURE}
          </p>
          <button
            type="button"
            onClick={() => navigate('/user/marketplace/checkout')}
            style={{
              width: '100%',
              padding: '16px 24px',
              background: gold,
              color: '#1a1428',
              border: 'none',
              borderRadius: 12,
              fontSize: 18,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  )
}
