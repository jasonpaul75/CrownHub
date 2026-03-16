import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

export default function UserOrders() {
  const currentUserId = auth.currentUser?.uid
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false)
      return
    }
    const unsub = onSnapshot(
      query(
        collection(db, 'marketplaceOrders'),
        where('buyerId', '==', currentUserId),
        orderBy('createdAt', 'desc'),
      ),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data(), _ts: d.data().createdAt })))
      },
      (err) => {
        console.error('marketplaceOrders snapshot error:', err)
        setLoading(false)
      },
    )
    setLoading(false)
    return () => unsub()
  }, [currentUserId])

  const boxStyle = {
    maxWidth: 560,
    width: '100%',
    margin: '0 auto 20px',
    padding: 24,
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }

  const formatPrice = (cents) => (cents != null ? '$' + (cents / 100).toFixed(2) : '')
  const formatDate = (ts) => {
    if (!ts) return ''
    const d = ts?.toDate ? ts.toDate() : (ts?.seconds ? new Date(ts.seconds * 1000) : new Date(ts))
    return d.toLocaleDateString(undefined, { dateStyle: 'medium' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }

  if (!currentUserId) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>
        <p>Sign in to view your orders.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>
        Loading…
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>My Orders</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
        Marketplace purchases completed through cart checkout.
      </p>

      {orders.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No orders yet.</p>
          <p style={{ margin: '12px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
            <Link to="/user/marketplace" style={{ color: gold, textDecoration: 'underline' }}>Browse the Marketplace</Link> and add items to cart to checkout.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {orders.map((o) => (
            <div key={o.id} style={boxStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Order #{o.id.slice(-8)}</span>
                <span style={{ fontSize: 15, fontWeight: 600, color: gold }}>{formatPrice(o.totalCents)}</span>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{formatDate(o.createdAt)}</p>
              {o.items?.length > 0 && (
                <ul style={{ margin: '12px 0 0', paddingLeft: 20, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  {o.items.map((it, i) => (
                    <li key={i}>
                      {it.name || 'Item'} × {it.quantity || 1}
                      {it.sellerId && (
                        <span style={{ marginLeft: 8, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                          — <Link to={`/user/profile/${it.sellerId}`} style={{ color: goldLight, textDecoration: 'none' }}>View seller</Link>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/user/marketplace"
                style={{
                  display: 'inline-block',
                  marginTop: 16,
                  padding: '8px 14px',
                  background: gold,
                  color: '#1a1428',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Back to Marketplace
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
