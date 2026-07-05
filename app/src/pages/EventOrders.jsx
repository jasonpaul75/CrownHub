import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, getDocs, query, orderBy, where } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import SkeletonLoader from '../components/SkeletonLoader'
import { cardGlass } from '../theme'

function formatPrice(cents) {
  if (cents == null || cents === undefined) return '$0.00'
  return `$${(cents / 100).toFixed(2)}`
}

function toDate(ts) {
  if (!ts?.toDate) return null
  return ts.toDate()
}

function orderInRange(order, startDate, endDate) {
  const d = toDate(order.createdAt)
  if (!d) return true
  if (startDate && d < startDate) return false
  if (endDate) {
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)
    if (d > end) return false
  }
  return true
}

function orderMatchesSearch(order, q) {
  if (!q || !q.trim()) return true
  const term = q.trim().toLowerCase()
  if (order.type === 'store') {
    if ((order.customerEmail || '').toLowerCase().includes(term)) return true
    const items = Array.isArray(order.items) ? order.items : []
    if (items.some((i) => (i.name || '').toLowerCase().includes(term))) return true
  } else if (order.type === 'contestant_signup') {
    if ((order.contestantName || '').toLowerCase().includes(term)) return true
    if ((order.contestantEmail || '').toLowerCase().includes(term)) return true
  }
  return false
}

function exportStoreOrdersCSV(orders, eventName) {
  const rows = [
    ['Date', 'Customer', 'Items', 'Total'],
    ...orders.map((o) => [
      o.createdAt?.toDate ? o.createdAt.toDate().toISOString() : '',
      o.customerEmail || '',
      Array.isArray(o.items) && o.items.length > 0
        ? o.items.map((i) => `${i.name || 'Item'} × ${i.quantity || 1}`).join('; ')
        : '',
      (o.amountTotal || 0) / 100,
    ]),
  ]
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(eventName || 'orders').replace(/[^a-z0-9]/gi, '_')}_store_orders.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function exportSignupOrdersCSV(orders, eventName) {
  const rows = [
    ['Date', 'Name', 'Email', 'Amount'],
    ...orders.map((o) => [
      o.createdAt?.toDate ? o.createdAt.toDate().toISOString() : '',
      o.contestantName || '',
      o.contestantEmail || '',
      (o.amountTotal || 0) / 100,
    ]),
  ]
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(eventName || 'orders').replace(/[^a-z0-9]/gi, '_')}_signup_orders.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function EventOrders() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [orders, setOrders] = useState([])
  const [voteCreditPayments, setVoteCreditPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [resendLoading, setResendLoading] = useState(null) // orderId when loading
  const [resendMsg, setResendMsg] = useState('')

  const load = useCallback(async () => {
    if (!eventId) return
    setLoadError('')
    try {
      const [eventSnap, ordersSnap, votePaymentsSnap] = await Promise.all([
        getDoc(doc(db, 'events', eventId)),
        getDocs(query(
          collection(db, 'events', eventId, 'orders'),
          orderBy('createdAt', 'desc')
        )),
        getDocs(query(
          collection(db, 'eventVoteCreditPayments'),
          where('eventId', '==', eventId)
        )),
      ])
      if (eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
      setOrders(ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setVoteCreditPayments(votePaymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (e) {
      setLoadError(e?.message || 'Could not load orders.')
    }
    setLoading(false)
  }, [eventId])
  useEffect(() => { load() }, [load])

  const filteredOrders = useMemo(() => {
    const startDt = startDate ? new Date(startDate) : null
    const endDt = endDate ? new Date(endDate) : null
    return orders
      .filter((o) => orderInRange(o, startDt, endDt))
      .filter((o) => orderMatchesSearch(o, searchQuery))
  }, [orders, startDate, endDate, searchQuery])

  const storeOrders = filteredOrders.filter((o) => o.type === 'store')
  const signupOrders = filteredOrders.filter((o) => o.type === 'contestant_signup')
  const storeTotal = storeOrders.reduce((s, o) => s + (o.amountTotal || 0), 0)
  const signupTotal = signupOrders.reduce((s, o) => s + (o.amountTotal || 0), 0)
  const voteCreditsTotal = voteCreditPayments.reduce((s, p) => s + (p.amountCents || 0), 0)
  const grandTotal = storeTotal + signupTotal + voteCreditsTotal

  if (loading) return (
    <div style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <div style={{ padding: 24, ...cardGlass, borderRadius: 20 }}>
        <SkeletonLoader variant="list" lines={4} />
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="ch-skeleton" style={{ height: 56, borderRadius: 12 }} />)}
        </div>
      </div>
    </div>
  )
  if (loadError && !event) return (
    <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
      <p style={{ margin: '0 0 16px', color: 'rgba(255,180,180,0.95)' }}>{loadError}</p>
      <button onClick={() => { setLoading(true); load(); }} style={{ padding: '10px 24px', background: 'var(--ch-gold)', color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Retry</button>
    </div>
  )
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (auth.currentUser?.uid !== event.directorId) {
    return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>
  }
  if (!hasEventAccess) return <DirectorUpgradePrompt />

  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer' }
  const btnPrimary = { padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }
  const box = { marginBottom: 24, padding: 24, ...cardGlass, borderRadius: 20 }
  const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 14 }
  const thStyle = { padding: '10px 12px', textAlign: 'left', background: '#f0f0f0', color: '#333', borderBottom: '2px solid #ddd', fontWeight: 600 }
  const tdStyle = { padding: '10px 12px', borderBottom: '1px solid #eee' }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 960, width: '100%', margin: '0 auto', textAlign: 'center' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-orders, .print-orders * { background: #fff !important; color: #333 !important; font-family: Arial, Helvetica, sans-serif !important; }
          .print-orders h1, .print-orders h2, .print-orders h3 { color: #1a1a2e !important; }
          .print-orders table th { background: #f0f0f0 !important; color: #333 !important; border-color: #999 !important; }
          .print-orders table td { color: #333 !important; border-color: #999 !important; }
          body { background: #fff !important; font-family: Arial, Helvetica, sans-serif !important; }
        }
        @media (max-width: 640px) {
          .orders-nav { flex-direction: column; align-items: stretch; }
          .orders-nav button { width: 100%; }
          .orders-filters { flex-direction: column; align-items: stretch; }
          .orders-filters input[type="search"] { min-width: auto; }
          .orders-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
          .orders-table { min-width: 400px; }
        }
      `}</style>

      <div className="no-print orders-nav" style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ ...btnSecondary, marginRight: 8 }}>
          ← Event settings
        </button>
        <button onClick={() => navigate(`/e/${eventId}`)} style={{ ...btnSecondary, marginRight: 8 }}>
          Open store →
        </button>
        <button onClick={() => navigate('/director')} style={{ ...btnSecondary, marginRight: 8 }}>
          Dashboard
        </button>
        {orders.length > 0 && (
          <>
            <button onClick={() => window.print()} style={{ ...btnPrimary, marginRight: 8 }}>
              Print / Save as PDF
            </button>
            <button onClick={() => exportStoreOrdersCSV(storeOrders, event.name)} disabled={storeOrders.length === 0} style={{ ...btnPrimary, marginRight: 8, background: '#555', opacity: storeOrders.length === 0 ? 0.6 : 1 }}>
              Export store CSV
            </button>
            <button onClick={() => exportSignupOrdersCSV(signupOrders, event.name)} disabled={signupOrders.length === 0} style={{ ...btnPrimary, background: '#555', opacity: signupOrders.length === 0 ? 0.6 : 1 }}>
              Export signups CSV
            </button>
          </>
        )}
      </div>

      <div className="no-print orders-filters" style={{ marginBottom: 20, display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Search by name, email, or item…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc', minWidth: 220, fontSize: 14 }}
          aria-label="Search orders"
        />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontSize: 14 }}>
          From:
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: 6, borderRadius: 6, border: '1px solid #ccc' }} aria-label="Filter from date" />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontSize: 14 }}>
          To:
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: 6, borderRadius: 6, border: '1px solid #ccc' }} aria-label="Filter to date" />
        </label>
        {(startDate || endDate || searchQuery) && (
          <button onClick={() => { setStartDate(''); setEndDate(''); setSearchQuery(''); }} style={{ ...btnSecondary, padding: '6px 12px', fontSize: 13 }}>
            Clear filters
          </button>
        )}
      </div>

      <div className="print-orders">
        <h1 style={{ margin: '0 0 8px 0', color: '#fff' }}>Orders & Revenue — {event.name}</h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Store purchases, contestant sign-ups, and vote credits</p>

        {orders.length === 0 ? (
          <div style={{ ...box, textAlign: 'center', color: 'rgba(255,255,255,0.9)', padding: 32 }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,0.95)', marginBottom: 8 }}>No orders yet</p>
            <p style={{ margin: 0, marginBottom: 12 }}>Orders will appear here when customers complete checkout or contestants sign up via your public store.</p>
            <p style={{ margin: 0, fontSize: 13 }}>Share your store link from Event settings to start receiving orders.</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div style={{ ...box, textAlign: 'center', color: 'rgba(255,255,255,0.9)', padding: 32 }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,0.95)', marginBottom: 8 }}>No matching orders</p>
            <p style={{ margin: 0 }}>Try adjusting your search or date filters. You have {orders.length} total order{orders.length !== 1 ? 's' : ''}.</p>
            <button onClick={() => { setSearchQuery(''); setStartDate(''); setEndDate(''); }} style={{ ...btnPrimary, marginTop: 16 }}>
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 16, display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#fff', fontSize: 15 }}>
                <strong>Store:</strong> {storeOrders.length} order{storeOrders.length !== 1 ? 's' : ''} — {formatPrice(storeTotal)}
              </span>
              <span style={{ color: '#fff', fontSize: 15 }}>
                <strong>Sign-ups:</strong> {signupOrders.length} — {formatPrice(signupTotal)}
              </span>
              {(voteCreditsTotal > 0 || event?.votingEnabled) && (
                <span style={{ color: '#fff', fontSize: 15 }}>
                  <strong>Vote credits:</strong> {voteCreditPayments.length} purchase{voteCreditPayments.length !== 1 ? 's' : ''} — {formatPrice(voteCreditsTotal)}
                </span>
              )}
              <span style={{ color: '#fff', fontSize: 15, fontWeight: 600 }}>
                <strong>Total revenue:</strong> {formatPrice(grandTotal)}
              </span>
            </div>

            {storeOrders.length > 0 && (
              <div style={box} className="orders-table-wrap">
                <h2 style={{ marginTop: 0, marginBottom: 16 }}>Store orders ({storeOrders.length})</h2>
                <table style={tableStyle} className="orders-table">
                  <thead>
                    <tr>
                      <th style={thStyle}>Date</th>
                      <th style={thStyle}>Customer</th>
                      <th style={thStyle}>Items</th>
                      <th style={thStyle}>Total</th>
                      <th style={thStyle} className="no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {storeOrders.map((o) => (
                      <tr key={o.id}>
                        <td style={tdStyle}>
                          {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString() : '—'}
                        </td>
                        <td style={tdStyle}>{o.customerEmail || '—'}</td>
                        <td style={tdStyle}>
                          {Array.isArray(o.items) && o.items.length > 0
                            ? o.items.map((i, idx) => (
                                <span key={idx}>
                                  {i.name || 'Item'} × {i.quantity || 1}
                                  {idx < o.items.length - 1 ? ', ' : ''}
                                </span>
                              ))
                            : '—'}
                        </td>
                        <td style={tdStyle}>{formatPrice(o.amountTotal)}</td>
                        <td style={tdStyle} className="no-print">
                          <button
                            type="button"
                            disabled={resendLoading === o.id}
                            onClick={async () => {
                              setResendLoading(o.id)
                              setResendMsg('')
                              try {
                                const fn = httpsCallable(functions, 'resendTicketEmail')
                                await fn({ eventId, orderId: o.id })
                                setResendMsg(`Ticket email sent to ${o.customerEmail || 'customer'}`)
                                setTimeout(() => setResendMsg(''), 4000)
                              } catch (err) {
                                setResendMsg(err.message || 'Failed to resend')
                                setTimeout(() => setResendMsg(''), 5000)
                              }
                              setResendLoading(null)
                            }}
                            style={{ ...btnPrimary, padding: '6px 12px', fontSize: 13 }}
                          >
                            {resendLoading === o.id ? 'Sending…' : 'Resend ticket email'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {resendMsg && (
                  <p style={{ margin: '12px 0 0 0', color: resendMsg.startsWith('Ticket') ? '#0a0' : '#c00', fontSize: 14 }}>{resendMsg}</p>
                )}
                <p style={{ margin: '12px 0 0 0', textAlign: 'right', fontWeight: 600 }}>Subtotal: {formatPrice(storeTotal)}</p>
              </div>
            )}

            {signupOrders.length > 0 && (
              <div style={box} className="orders-table-wrap">
                <h2 style={{ marginTop: 0, marginBottom: 16 }}>Contestant sign-ups ({signupOrders.length})</h2>
                <table style={tableStyle} className="orders-table">
                  <thead>
                    <tr>
                      <th style={thStyle}>Date</th>
                      <th style={thStyle}>Name</th>
                      <th style={thStyle}>Email</th>
                      <th style={thStyle}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {signupOrders.map((o) => (
                      <tr key={o.id}>
                        <td style={tdStyle}>
                          {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString() : '—'}
                        </td>
                        <td style={tdStyle}>{o.contestantName || '—'}</td>
                        <td style={tdStyle}>{o.contestantEmail || '—'}</td>
                        <td style={tdStyle}>{formatPrice(o.amountTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p style={{ margin: '12px 0 0 0', textAlign: 'right', fontWeight: 600 }}>Subtotal: {formatPrice(signupTotal)}</p>
              </div>
            )}

            {(storeOrders.length > 0 || signupOrders.length > 0 || voteCreditPayments.length > 0) && (
              <p style={{ margin: '0 0 24px 0', fontSize: 18, fontWeight: 600, color: '#fff' }}>Total revenue: {formatPrice(grandTotal)}</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
