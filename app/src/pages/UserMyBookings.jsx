import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

export default function UserMyBookings() {
  const currentUserId = auth.currentUser?.uid
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false)
      return
    }
    const unsub = onSnapshot(
      query(collection(db, 'vendorBookings'), where('buyerId', '==', currentUserId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setBookings(list)
      },
      (err) => {
        console.error('vendorBookings snapshot error:', err)
      }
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

  if (!currentUserId) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>
        <p>Sign in to view your bookings.</p>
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
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>My Bookings</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
        Service booking requests you&apos;ve submitted. Vendors will accept or decline.
      </p>

      {bookings.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No booking requests yet.</p>
          <p style={{ margin: '12px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
            Browse the <Link to="/user/marketplace" style={{ color: gold, textDecoration: 'underline' }}>Marketplace</Link> and use &quot;Request booking&quot; on services to book appointments.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bookings.map((b) => (
            <div key={b.id} style={{ ...boxStyle, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ color: '#fff', fontSize: 16 }}>{b.itemName}</strong>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: gold }}>{b.slotDate} · {b.slotStart}–{b.slotEnd}</p>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                  With vendor @{b.vendorUsername || 'Vendor'}
                </p>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: 6,
                    padding: '2px 8px',
                    background:
                      b.status === 'accepted'
                        ? 'rgba(100,200,100,0.3)'
                        : b.status === 'declined'
                        ? 'rgba(255,100,100,0.2)'
                        : 'rgba(201,162,39,0.2)',
                    color: b.status === 'accepted' ? '#90EE90' : b.status === 'declined' ? '#ff9c9c' : goldLight,
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                >
                  {b.status}
                </span>
              </div>
              <Link
                to={`/user/profile/${b.vendorId}`}
                style={{
                  padding: '8px 14px',
                  background: gold,
                  color: '#1a1428',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                View vendor
              </Link>
              {b.vendorId && b.serviceItemId && (
                <Link
                  to={`/user/marketplace/item/${b.vendorId}/${b.serviceItemId}`}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(255,255,255,0.15)',
                    color: goldLight,
                    border: '1px solid rgba(255,255,255,0.3)',
                    borderRadius: 8,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  View listing
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
