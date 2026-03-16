import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, onSnapshot, query, where, orderBy, limit, updateDoc, doc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

export default function UserNotifications() {
  const currentUserId = auth.currentUser?.uid
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false)
      return
    }
    const unsub = onSnapshot(
      query(
        collection(db, 'users', currentUserId, 'notifications'),
        orderBy('createdAt', 'desc'),
        limit(50),
      ),
      (snap) => {
        setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data(), _ref: d.ref })))
      },
      (err) => console.error('notifications snapshot error:', err),
    )
    setLoading(false)
    return () => unsub()
  }, [currentUserId])

  async function markAsRead(notif) {
    if (!notif._ref || notif.read) return
    try {
      await updateDoc(notif._ref, { read: true })
    } catch (e) {
      console.error(e)
    }
  }

  const boxStyle = {
    maxWidth: 560,
    width: '100%',
    margin: '0 auto 16px',
    padding: 20,
    ...cardGlass,
    borderRadius: 16,
    border: '1px solid rgba(201,162,39,0.25)',
  }

  if (!currentUserId) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: 48, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>
        <p>Sign in to view notifications.</p>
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
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 24, color: gold }}>Notifications</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
        Booking updates and other alerts.
      </p>

      {notifications.length === 0 ? (
        <div style={boxStyle}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No notifications yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {notifications.map((n) => {
            const linkTo = n.type === 'marketplace_sale'
              ? `/user/profile/${currentUserId}/store`
              : '/user/bookings'
            return (
              <Link
                key={n.id}
                to={linkTo}
                onClick={() => markAsRead(n)}
                style={{ textDecoration: 'none' }}
              >
                <div
                  style={{
                    ...boxStyle,
                    background: n.read ? undefined : 'rgba(201,162,39,0.08)',
                    borderColor: n.read ? 'rgba(201,162,39,0.25)' : 'rgba(201,162,39,0.4)',
                    cursor: 'pointer',
                  }}
                >
                  {n.type === 'booking_status' && (
                    <>
                      <p style={{ margin: 0, fontSize: 15, color: '#fff' }}>
                        <strong>@{n.vendorUsername || 'Vendor'}</strong> {n.status === 'accepted' ? 'accepted' : 'declined'} your booking for <strong>{n.itemName}</strong>
                      </p>
                      <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
                        {n.slotDate} · {n.slotStart}–{n.slotEnd}
                      </p>
                      <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </>
                  )}
                  {n.type === 'marketplace_sale' && (
                    <>
                      <p style={{ margin: 0, fontSize: 15, color: '#fff' }}>
                        New sale: <strong>{n.itemNames || 'Items'}</strong> purchased by @{n.buyerUsername || 'Buyer'}
                      </p>
                      <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </>
                  )}
                  {n.type !== 'booking_status' && n.type !== 'marketplace_sale' && (
                    <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>{n.text || 'Notification'}</p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
