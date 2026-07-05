import { useContext, useRef, useState, useEffect } from 'react'
import { collection, getDocs, addDoc, deleteDoc } from 'firebase/firestore'
import { EventDetailContext } from '../EventDetailContext'
import ConfirmDialog from '../components/ConfirmDialog'

export default function EventStoreConfig() {
  const ctx = useContext(EventDetailContext)
  const storeBgInputRef = useRef(null)
  const [expandedSection, setExpandedSection] = useState(null)
  const [expandedItemIds, setExpandedItemIds] = useState(() => new Set())
  const [registrationOptionalForm, setRegistrationOptionalForm] = useState({ areaId: '', price: '' })
  const [itemToRemove, setItemToRemove] = useState(null) // { type: 'product'|'service', id, name }
  const [searchProducts, setSearchProducts] = useState('')
  const [searchServices, setSearchServices] = useState('')
  const [promoCodes, setPromoCodes] = useState([])
  const [promoForm, setPromoForm] = useState({ code: '', discountPercent: '', discountCents: '', maxUses: '' })
  const [promoSaving, setPromoSaving] = useState(false)
  const filterList = (list, q, getText) =>
    !q?.trim() ? list : list.filter((x) => (getText(x) || '').toLowerCase().includes(q.trim().toLowerCase()))

  const toggleItem = (key) => {
    setExpandedItemIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  useEffect(() => {
    if (!ctx) return
    const { eventId, event, db } = ctx
    if (expandedSection === 'voting' && event?.votingEnabled && eventId) {
      getDocs(collection(db, 'events', eventId, 'promoCodes')).then((snap) => {
        setPromoCodes(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }).catch(() => {})
    }
  }, [ctx, expandedSection])

  if (!ctx) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>EventStoreConfig must be used within EventDetailLayout.</div>

  const {
    eventId,
    navigate,
    event,
    loadEvent,
    setMessage,
    showToast,
    inputStyle,
    btnPrimary,
    btnDanger,
    uploadStoreBackground,
    removeStoreBackground,
    saving,
    userDoc,
    products,
    productForm,
    setProductForm,
    productEditing,
    setProductEditing,
    addProduct,
    updateProduct,
    removeProduct,
    services,
    serviceForm,
    setServiceForm,
    serviceEditing,
    setServiceEditing,
    addService,
    updateService,
    removeService,
    ticketedPortions,
    portionForm,
    setPortionForm,
    addPortion,
    removePortion,
    updateDoc,
    doc,
    db,
    connectLoading,
    setConnectLoading,
    functions,
    httpsCallable,
    signUpFeeInput,
    setSignUpFeeInput,
    areas,
  } = ctx

  const filteredServices = filterList(services || [], searchServices, (s) => `${s.name || ''} ${s.description || ''}`)

  const iconSize = 28
  const sectionCards = [
    {
      key: 'setup',
      label: 'Store setup',
      count: null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
    {
      key: 'voting',
      label: 'Audience voting',
      count: event?.votingEnabled ? 'On' : null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 12 2 2 4-4" />
          <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
    },
    {
      key: 'stripe',
      label: 'Stripe Connect',
      count: null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
          <line x1="1" y1="10" x2="23" y2="10" />
        </svg>
      ),
    },
    {
      key: 'signup',
      label: 'Contestant sign-up',
      count: null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <line x1="20" y1="8" x2="20" y2="14" />
          <line x1="23" y1="11" x2="17" y2="11" />
        </svg>
      ),
    },
    {
      key: 'registration',
      label: 'Registration & check-in',
      count: event?.registrationEnabled ? (event?.registrationMode === 'registration_and_schedule' ? 'On + Schedule' : 'On') : null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      key: 'tickets',
      label: 'Event tickets',
      count: ticketedPortions?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
          <path d="M13 5v2" />
          <path d="M13 17v2" />
          <path d="M13 11v2" />
        </svg>
      ),
    },
    {
      key: 'merchandise',
      label: 'Merchandise',
      count: products?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
    {
      key: 'services',
      label: 'Services',
      count: services?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
  ]

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <button
        onClick={() => navigate(`/director/event/${eventId}`)}
        style={{ padding: '8px 16px', marginBottom: 24, background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}
      >
        ← Back to event
      </button>

      {/* Event store */}
      <h2 style={{ marginTop: 0, marginBottom: 8, color: '#fff' }}>Event store</h2>
        <p style={{ color: '#fff', marginBottom: 16, opacity: 0.9 }}>
          Enable a public store page to sell merchandise, accept contestant sign-ups, and offer services. Payments go directly to your Stripe account.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
          {sectionCards.map((c) => {
            const isExpanded = expandedSection === c.key
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setExpandedSection(isExpanded ? null : c.key)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)',
                  fontSize: 'clamp(14px, 2.5vw, 16px)',
                  fontWeight: 600,
                  color: isExpanded ? '#fff' : '#1a1428',
                  background: isExpanded ? 'var(--ch-gold-dark)' : 'var(--ch-gold-light)',
                  border: '2px solid var(--ch-gold-dark)',
                  borderRadius: 14,
                  cursor: 'pointer',
                  boxShadow: isExpanded ? '0 0 24px rgba(201,162,39,0.4)' : '0 2px 12px rgba(0,0,0,0.15)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center' }}>{c.icon}</span>
                {c.label}{c.count != null && c.count > 0 ? ` (${c.count})` : ''}
              </button>
            )
          })}
        </div>
        {event?.publicStoreEnabled && (
          <div style={{ marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => navigate(`/director/event/${eventId}/orders`)}
              className="ch-btn"
style={{ padding: '10px 20px', fontSize: 14 }}
            >
              View orders
            </button>
          </div>
        )}

        {expandedSection === 'voting' && (
        <div style={{ marginBottom: 24, padding: 20, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>Audience voting</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, margin: '0 0 16px 0', lineHeight: 1.5 }}>
            Let attendees buy vote credits for this event. You receive 90% of credit sales; credits expire when you finish the event. Requires Stripe Connect.
          </p>
          {!userDoc?.stripeConnectAccountId ? (
            <p style={{ color: '#e5c76b', margin: 0, fontSize: 14 }}>
              Connect Stripe first (Stripe Connect section) to enable audience voting.
            </p>
          ) : (
            <>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!event?.votingEnabled}
                  onChange={async (e) => {
                    setMessage('')
                    try {
                      await updateDoc(doc(db, 'events', eventId), { votingEnabled: e.target.checked })
                      loadEvent()
                      showToast(e.target.checked ? 'Audience voting enabled.' : 'Audience voting disabled.')
                    } catch (err) {
                      setMessage(err.message || 'Could not update.')
                    }
                  }}
                />
                <span>Enable audience voting</span>
              </label>
              {event?.votingEnabled && (
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: 15, color: '#e5c76b' }}>Vote credit promo codes</h4>
                  <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13, margin: '0 0 12px 0' }}>Create discount codes for vote credit purchases. Use percent (e.g. 10) or fixed cents (e.g. 500 = $5).</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 16 }}>
                    <input placeholder="Code (e.g. SAVE10)" value={promoForm.code} onChange={(e) => setPromoForm((f) => ({ ...f, code: e.target.value }))} style={{ ...inputStyle, width: 120, background: '#fff', color: '#333' }} />
                    <input placeholder="% off" value={promoForm.discountPercent} onChange={(e) => setPromoForm((f) => ({ ...f, discountPercent: e.target.value }))} style={{ ...inputStyle, width: 70, background: '#fff', color: '#333' }} />
                    <input placeholder="Or $ off (cents)" value={promoForm.discountCents} onChange={(e) => setPromoForm((f) => ({ ...f, discountCents: e.target.value }))} style={{ ...inputStyle, width: 100, background: '#fff', color: '#333' }} />
                    <input placeholder="Max uses (blank=unlimited)" value={promoForm.maxUses} onChange={(e) => setPromoForm((f) => ({ ...f, maxUses: e.target.value }))} style={{ ...inputStyle, width: 100, background: '#fff', color: '#333' }} />
                    <button
                      type="button"
                      disabled={promoSaving || !promoForm.code.trim()}
                      onClick={async () => {
                        const code = promoForm.code.trim().toLowerCase()
                        const pct = parseInt(promoForm.discountPercent, 10)
                        const cents = parseInt(promoForm.discountCents, 10)
                        const max = parseInt(promoForm.maxUses, 10)
                        if (!code) return
                        if (Number.isNaN(pct) && Number.isNaN(cents)) { setMessage('Enter percent or fixed discount.'); return }
                        setPromoSaving(true)
                        setMessage('')
                        try {
                          await addDoc(collection(db, 'events', eventId, 'promoCodes'), {
                            code,
                            discountPercent: !Number.isNaN(pct) && pct > 0 ? pct : null,
                            discountCents: !Number.isNaN(cents) && cents > 0 ? cents : null,
                            maxUses: !Number.isNaN(max) && max > 0 ? max : null,
                            usedCount: 0,
                          })
                          setPromoForm({ code: '', discountPercent: '', discountCents: '', maxUses: '' })
                          const snap = await getDocs(collection(db, 'events', eventId, 'promoCodes'))
                          setPromoCodes(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
                          showToast('Promo code added.')
                        } catch (err) {
                          setMessage(err.message || 'Could not add.')
                        }
                        setPromoSaving(false)
                      }}
                      style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14 }}
                    >
                      Add
                    </button>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {promoCodes.map((p) => (
                      <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.15)' }}>
                        <span style={{ color: '#fff' }}>
                          <strong>{p.code}</strong>
                          {p.discountPercent ? ` — ${p.discountPercent}% off` : p.discountCents ? ` — $${(p.discountCents / 100).toFixed(2)} off` : ''}
                          {p.maxUses ? ` (${p.usedCount || 0}/${p.maxUses} uses)` : ` (${p.usedCount || 0} uses)`}
                        </span>
                        <button type="button" onClick={async () => { try { await deleteDoc(doc(db, 'events', eventId, 'promoCodes', p.id)); setPromoCodes((prev) => prev.filter((x) => x.id !== p.id)); showToast('Removed.'); } catch (err) { setMessage(err.message); } }} style={{ ...btnDanger, padding: '4px 10px', fontSize: 12 }}>Remove</button>
                      </li>
                    ))}
                  </ul>
                  {promoCodes.length === 0 && <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, margin: 0 }}>No promo codes yet.</p>}
                </div>
              )}
            </>
          )}
        </div>
        )}
        {expandedSection === 'setup' && (
        <div style={{ color: 'rgba(255,255,255,0.95)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={!!event?.publicStoreEnabled}
              onChange={async (e) => {
                setMessage('')
                try {
                  await updateDoc(doc(db, 'events', eventId), { publicStoreEnabled: e.target.checked })
                  loadEvent()
                  showToast(e.target.checked ? 'Store enabled.' : 'Store disabled.')
                } catch (err) {
                  setMessage(err.message || 'Could not update.')
                }
              }}
            />
            <span>Enable public store</span>
          </label>
        </div>
        <div style={{ marginBottom: 16, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: 16, color: 'rgba(255,255,255,0.95)' }}>Store background / logo</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, margin: '0 0 12px 0' }}>
            Upload a logo or image to use as the background of your public store page. Customers will see this when they visit your store.
          </p>
          {event?.storeBackgroundUrl ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 120,
                  height: 72,
                  backgroundImage: `url(${event.storeBackgroundUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  borderRadius: 8,
                  border: '1px solid #ddd',
                }}
                title="Current store background"
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  ref={storeBgInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadStoreBackground(f)
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => storeBgInputRef.current?.click()}
                  disabled={saving}
                  style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14, background: '#555' }}
                >
                  {saving ? 'Uploading…' : 'Replace image'}
                </button>
                <button type="button" onClick={removeStoreBackground} style={btnDanger}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div>
              <input
                ref={storeBgInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadStoreBackground(f)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                onClick={() => storeBgInputRef.current?.click()}
                disabled={saving}
                style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14 }}
              >
                {saving ? 'Uploading…' : 'Upload logo / background image'}
              </button>
            </div>
          )}
        </div>
        {event?.publicStoreEnabled && (
          <div style={{ padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, marginTop: 16, border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)' }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Store link</p>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>Share this link for merchandise, sign-up, and services.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <code style={{ flex: 1, minWidth: 200, padding: '10px 12px', background: '#fff', borderRadius: 6, border: '1px solid #ddd', fontSize: 14 }}>
                {typeof window !== 'undefined' ? `${window.location.origin}/e/${eventId}` : `.../e/${eventId}`}
              </code>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/e/${eventId}`
                  navigator.clipboard.writeText(url).then(() => showToast('Link copied!')).catch(() => setMessage('Could not copy.'))
                }}
                style={{ ...btnPrimary, padding: '10px 16px' }}
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/e/${eventId}`
                  window.open(url, '_blank', 'noopener')
                }}
                style={{ ...btnPrimary, padding: '10px 16px', background: '#555' }}
              >
                Open store →
              </button>
            </div>
          </div>
        )}
        </div>
        )}

        {expandedSection === 'stripe' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, color: 'rgba(255,255,255,0.95)', border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)' }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Stripe Connect (direct payouts)</p>
          <p style={{ margin: '0 0 12px 0', fontSize: 14 }}>
            Connect your Stripe account to receive payments from merchandise, sign-ups, and services.
          </p>
          {userDoc?.stripeConnectAccountId ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ color: 'rgba(255,255,255,0.95)', fontWeight: 600 }}>✓ Stripe connected</span>
              <button
                type="button"
                disabled={connectLoading}
                onClick={async () => {
                  setConnectLoading(true)
                  setMessage('')
                  try {
                    const createLink = httpsCallable(functions, 'createAccountLink')
                    const { data } = await createLink({ type: 'account_update', origin: window.location.origin, returnPath: `/director/event/${eventId}` })
                    if (data?.url) window.location.href = data.url
                    else setMessage('Could not open Stripe.')
                  } catch (err) {
                    setMessage(err.message || 'Could not open Stripe dashboard.')
                  }
                  setConnectLoading(false)
                }}
                style={{ ...btnPrimary, padding: '8px 16px', background: '#555' }}
              >
                {connectLoading ? 'Opening…' : 'Manage Stripe'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={connectLoading}
              onClick={async () => {
                setConnectLoading(true)
                setMessage('')
                try {
                  const createAccount = httpsCallable(functions, 'createConnectAccount')
                  await createAccount({})
                  const createLink = httpsCallable(functions, 'createAccountLink')
                  const { data } = await createLink({ origin: window.location.origin, returnPath: `/director/event/${eventId}` })
                  if (data?.url) window.location.href = data.url
                  else showToast('Account created. Refresh to continue.')
                } catch (err) {
                  setMessage(err.message || 'Could not connect Stripe.')
                }
                setConnectLoading(false)
              }}
              style={{ ...btnPrimary, padding: '10px 20px' }}
            >
              {connectLoading ? 'Connecting…' : 'Connect Stripe'}
            </button>
          )}
        </div>
        )}

        {expandedSection === 'signup' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, color: 'rgba(255,255,255,0.95)', border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Contestant sign-up</h3>
          <h4 style={{ margin: '16px 0 8px 0', color: 'var(--ch-gold)', fontSize: 15 }}>Registration & check-in</h4>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 13, margin: '0 0 12px 0', lineHeight: 1.4 }}>
            Enable registration with invoice and single QR per contestant for check-in and schedule tracking. Contestants receive invoice + QR by email.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!event?.registrationEnabled}
                onChange={async (e) => {
                  setMessage('')
                  try {
                    await updateDoc(doc(db, 'events', eventId), { registrationEnabled: e.target.checked })
                    loadEvent()
                    showToast(e.target.checked ? 'Registration enabled.' : 'Registration disabled.')
                  } catch (err) {
                    setMessage(err.message || 'Could not update.')
                  }
                }}
              />
              <span>Enable registration</span>
            </label>
            {event?.registrationEnabled && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Mode</label>
                  <select
                    value={event?.registrationMode || 'registration_only'}
                    onChange={async (e) => {
                      setMessage('')
                      try {
                        await updateDoc(doc(db, 'events', eventId), { registrationMode: e.target.value })
                        loadEvent()
                        showToast('Mode updated.')
                      } catch (err) {
                        setMessage(err.message || 'Could not update.')
                      }
                    }}
                    style={{ ...inputStyle, background: '#fff', color: '#333', maxWidth: 280 }}
                  >
                    <option value="registration_only">Registration only</option>
                    <option value="registration_and_schedule">Registration + Schedule tracking</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Mandatory competitions (from Areas)</label>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
                    Areas marked &quot;Mandatory&quot; in Event Management → Areas of competition. Set price per mandatory area.
                  </p>
                  {(areas || []).filter((a) => a.mandatory !== false).length === 0 ? (
                    <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', margin: 0 }}>No mandatory areas yet. Go to Event Management → Areas and check &quot;Mandatory&quot; for each required area.</p>
                  ) : (
                    (areas || []).filter((a) => a.mandatory !== false).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((area) => {
                      const prices = event?.registrationMandatoryPrices || {}
                      const priceCents = prices[area.id] ?? 0
                      return (
                        <div key={area.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ minWidth: 140 }}>{area.name || 'Area'}</span>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                            Price ($)
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0"
                              value={priceCents ? (priceCents / 100).toFixed(2) : ''}
                              onChange={(e) => {
                                const v = Math.round(parseFloat(e.target.value || 0) * 100)
                                const next = { ...(event?.registrationMandatoryPrices || {}), [area.id]: Math.max(0, v) }
                                updateDoc(doc(db, 'events', eventId), { registrationMandatoryPrices: next }).then(() => {
                                  loadEvent()
                                  showToast('Price updated.')
                                }).catch((err) => setMessage(err.message || 'Could not update.'))
                              }}
                              style={{ width: 80, ...inputStyle }}
                            />
                          </label>
                        </div>
                      )
                    })
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Optional competitions (contestants choose)</label>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
                    Add optional areas (from Areas marked &quot;Optional&quot;) with individual prices per line.
                  </p>
                  {(event?.registrationOptionals || []).map((opt, idx) => {
                    const area = (areas || []).find((a) => a.id === opt.areaId)
                    return (
                      <div key={opt.areaId || idx} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ minWidth: 120 }}>{area?.name || opt.name || 'Optional'}</span>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                          $<input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0"
                            value={opt.priceCents ? (opt.priceCents / 100).toFixed(2) : ''}
                            onChange={async (e) => {
                              const v = Math.round(parseFloat(e.target.value || 0) * 100)
                              const next = (event?.registrationOptionals || []).map((o, i) => i === idx ? { ...o, priceCents: Math.max(0, v) } : o)
                              await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                              loadEvent()
                              showToast('Price updated.')
                            }}
                            style={{ width: 70, ...inputStyle }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = (event?.registrationOptionals || []).filter((o, i) => i !== idx)
                            await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                            loadEvent()
                            showToast('Optional removed.')
                          }}
                          style={btnDanger}
                        >
                          Remove
                        </button>
                      </div>
                    )
                  })}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <label style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>Add optional</label>
                      <select
                        id="reg-optional-area"
                        value={registrationOptionalForm.areaId}
                        onChange={(e) => setRegistrationOptionalForm((f) => ({ ...f, areaId: e.target.value }))}
                        style={{ ...inputStyle, background: '#fff', color: '#333', width: '100%' }}
                      >
                        <option value="">— Select area —</option>
                        {(areas || []).filter((a) => a.mandatory === false && !(event?.registrationOptionals || []).some((o) => o.areaId === a.id)).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((a) => (
                          <option key={a.id} value={a.id}>{a.name || 'Area'}</option>
                        ))}
                      </select>
                    </div>
                    <div style={{ width: 90 }}>
                      <label style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={registrationOptionalForm.price}
                        onChange={(e) => setRegistrationOptionalForm((f) => ({ ...f, price: e.target.value }))}
                        style={inputStyle}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!registrationOptionalForm.areaId}
                      onClick={async () => {
                        const area = (areas || []).find((a) => a.id === registrationOptionalForm.areaId)
                        if (!area) return
                        const priceCents = Math.round(parseFloat(registrationOptionalForm.price || 0) * 100)
                        const next = [...(event?.registrationOptionals || []), { areaId: area.id, name: area.name, priceCents }]
                        await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                        loadEvent()
                        setRegistrationOptionalForm({ areaId: '', price: '' })
                        showToast('Optional added.')
                      }}
                      style={btnPrimary}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <hr style={{ border: 'none', borderTop: '1px solid rgba(201,162,39,0.4)', margin: '24px 0 16px' }} />
          <h4 style={{ margin: '0 0 8px 0', color: 'var(--ch-gold)', fontSize: 15 }}>Public store sign-up</h4>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 13, margin: '0 0 12px 0' }}>Allow contestants to sign up via the public store. Set entry fee (0 for free).</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!event?.signUpEnabled}
                onChange={async (e) => {
                  setMessage('')
                  try {
                    await updateDoc(doc(db, 'events', eventId), { signUpEnabled: e.target.checked })
                    loadEvent()
                    showToast(e.target.checked ? 'Sign-up enabled.' : 'Sign-up disabled.')
                  } catch (err) {
                    setMessage(err.message || 'Could not update.')
                  }
                }}
              />
              <span>Enable contestant sign-up</span>
            </label>
            {event?.signUpEnabled && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontWeight: 600 }}>Entry fee ($):</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={signUpFeeInput !== '' ? signUpFeeInput : ((event?.signUpFeeCents ?? 0) / 100).toFixed(2)}
                  onChange={(e) => setSignUpFeeInput(e.target.value)}
                  onBlur={async () => {
                    const val = Math.round(parseFloat(signUpFeeInput || (event?.signUpFeeCents ?? 0) / 100) * 100)
                    setSignUpFeeInput('')
                    setMessage('')
                    try {
                      await updateDoc(doc(db, 'events', eventId), { signUpFeeCents: Math.max(0, val) })
                      loadEvent()
                      showToast('Entry fee updated.')
                    } catch (err) {
                      setMessage(err.message || 'Could not update.')
                    }
                  }}
                  style={{ width: 80, ...inputStyle }}
                />
              </div>
            )}
          </div>
        </div>
        )}

        {expandedSection === 'registration' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, color: 'rgba(255,255,255,0.95)', border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Registration & check-in</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16 }}>
            Enable registration with invoice, single QR per contestant for check-in and schedule tracking. Contestants receive invoice + QR by email.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!event?.registrationEnabled}
                onChange={async (e) => {
                  setMessage('')
                  try {
                    await updateDoc(doc(db, 'events', eventId), { registrationEnabled: e.target.checked })
                    loadEvent()
                    showToast(e.target.checked ? 'Registration enabled.' : 'Registration disabled.')
                  } catch (err) {
                    setMessage(err.message || 'Could not update.')
                  }
                }}
              />
              <span>Enable registration</span>
            </label>
            {event?.registrationEnabled && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Mode</label>
                  <select
                    value={event?.registrationMode || 'registration_only'}
                    onChange={async (e) => {
                      setMessage('')
                      try {
                        await updateDoc(doc(db, 'events', eventId), { registrationMode: e.target.value })
                        loadEvent()
                        showToast('Mode updated.')
                      } catch (err) {
                        setMessage(err.message || 'Could not update.')
                      }
                    }}
                    style={{ ...inputStyle, background: '#fff', color: '#333', maxWidth: 280 }}
                  >
                    <option value="registration_only">Registration only</option>
                    <option value="registration_and_schedule">Registration + Schedule tracking</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Mandatory competitions (from Areas)</label>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
                    Areas marked &quot;Mandatory&quot; in Event Management → Areas of competition. Set price per mandatory area.
                  </p>
                  {(areas || []).filter((a) => a.mandatory !== false).length === 0 ? (
                    <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', margin: 0 }}>No mandatory areas yet. Go to Event Management → Areas and check &quot;Mandatory&quot; for each required area.</p>
                  ) : (
                    (areas || []).filter((a) => a.mandatory !== false).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((area) => {
                      const prices = event?.registrationMandatoryPrices || {}
                      const priceCents = prices[area.id] ?? 0
                      return (
                        <div key={area.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ minWidth: 140 }}>{area.name || 'Area'}</span>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                            Price ($)
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0"
                              value={priceCents ? (priceCents / 100).toFixed(2) : ''}
                              onChange={(e) => {
                                const v = Math.round(parseFloat(e.target.value || 0) * 100)
                                const next = { ...(event?.registrationMandatoryPrices || {}), [area.id]: Math.max(0, v) }
                                updateDoc(doc(db, 'events', eventId), { registrationMandatoryPrices: next }).then(() => {
                                  loadEvent()
                                  showToast('Price updated.')
                                }).catch((err) => setMessage(err.message || 'Could not update.'))
                              }}
                              style={{ width: 80, ...inputStyle }}
                            />
                          </label>
                        </div>
                      )
                    })
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontWeight: 600 }}>Optional competitions (contestants choose)</label>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
                    Add optional areas (from Areas marked &quot;Optional&quot;) with individual prices per line.
                  </p>
                  {(event?.registrationOptionals || []).map((opt, idx) => {
                    const area = (areas || []).find((a) => a.id === opt.areaId)
                    return (
                      <div key={opt.areaId || idx} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ minWidth: 120 }}>{area?.name || opt.name || 'Optional'}</span>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                          $<input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0"
                            value={opt.priceCents ? (opt.priceCents / 100).toFixed(2) : ''}
                            onChange={async (e) => {
                              const v = Math.round(parseFloat(e.target.value || 0) * 100)
                              const next = (event?.registrationOptionals || []).map((o, i) => i === idx ? { ...o, priceCents: Math.max(0, v) } : o)
                              await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                              loadEvent()
                              showToast('Price updated.')
                            }}
                            style={{ width: 70, ...inputStyle }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = (event?.registrationOptionals || []).filter((o, i) => i !== idx)
                            await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                            loadEvent()
                            showToast('Optional removed.')
                          }}
                          style={btnDanger}
                        >
                          Remove
                        </button>
                      </div>
                    )
                  })}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <label style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>Add optional</label>
                      <select
                        value={registrationOptionalForm.areaId}
                        onChange={(e) => setRegistrationOptionalForm((f) => ({ ...f, areaId: e.target.value }))}
                        style={{ ...inputStyle, background: '#fff', color: '#333', width: '100%' }}
                      >
                        <option value="">— Select area —</option>
                        {(areas || []).filter((a) => a.mandatory === false && !(event?.registrationOptionals || []).some((o) => o.areaId === a.id)).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((a) => (
                          <option key={a.id} value={a.id}>{a.name || 'Area'}</option>
                        ))}
                      </select>
                    </div>
                    <div style={{ width: 90 }}>
                      <label style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={registrationOptionalForm.price}
                        onChange={(e) => setRegistrationOptionalForm((f) => ({ ...f, price: e.target.value }))}
                        style={inputStyle}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!registrationOptionalForm.areaId}
                      onClick={async () => {
                        const area = (areas || []).find((a) => a.id === registrationOptionalForm.areaId)
                        if (!area) return
                        const priceCents = Math.round(parseFloat(registrationOptionalForm.price || 0) * 100)
                        const next = [...(event?.registrationOptionals || []), { areaId: area.id, name: area.name, priceCents }]
                        await updateDoc(doc(db, 'events', eventId), { registrationOptionals: next })
                        loadEvent()
                        setRegistrationOptionalForm({ areaId: '', price: '' })
                        showToast('Optional added.')
                      }}
                      style={btnPrimary}
                    >
                      Add
                    </button>
                  </div>
                </div>
                <p style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/director/event/${eventId}/scanner`)}
                    style={{ ...btnPrimary, padding: '8px 16px', background: '#1e40af', fontSize: 14 }}
                  >
                    Open scanner (check-in)
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
        )}

        {expandedSection === 'tickets' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', color: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(8px)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Event tickets</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16 }}>
            Define ticket types (main event, Prelims Day 1, Finals, VIP). Customers buy on the store and receive QR codes by email. Use the scanner to validate at entry.
          </p>
          <p style={{ marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => navigate(`/director/event/${eventId}/scanner`)}
              style={{ ...btnPrimary, padding: '8px 16px', background: '#1e40af', fontSize: 14 }}
            >
              Open ticket scanner
            </button>
          </p>
          <form onSubmit={addPortion} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Name</label>
                <input placeholder="e.g. Main Event, Finals, VIP" value={portionForm?.name ?? ''} onChange={(e) => setPortionForm((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              </div>
              <div style={{ width: 100 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Price ($)</label>
                <input type="number" step="0.01" min="0" placeholder="25.00" value={portionForm?.price ?? ''} onChange={(e) => setPortionForm((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Date/time (optional)</label>
                <input type="datetime-local" value={portionForm?.dateTime ?? ''} onChange={(e) => setPortionForm((p) => ({ ...p, dateTime: e.target.value }))} style={inputStyle} />
              </div>
              <div style={{ width: 80 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Capacity</label>
                <input type="number" min="0" placeholder="—" value={portionForm?.capacity ?? ''} onChange={(e) => setPortionForm((p) => ({ ...p, capacity: e.target.value }))} style={inputStyle} />
              </div>
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add ticket type'}</button>
            </div>
          </form>
          {(ticketedPortions?.length ?? 0) > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {[...(ticketedPortions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((p) => {
                const key = `ticket-${p.id}`
                const isOpen = expandedItemIds.has(key)
                return (
                  <li key={p.id} style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      onClick={() => toggleItem(key)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        textAlign: 'left',
                        background: 'var(--ch-gold-light)',
                        color: 'var(--ch-purple-dark)',
                        border: '2px solid var(--ch-gold-dark)',
                        borderRadius: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {p.name} — ${((p.price || 0) / 100).toFixed(2)}
                    </button>
                    {isOpen && (
                      <div style={{ padding: 16, marginTop: 4, background: 'rgba(80,60,120,0.35)', borderRadius: 8, border: '1px solid rgba(201,162,39,0.4)' }}>
                        <div style={{ marginBottom: 8 }}>
                          <strong>{p.name}</strong> — ${((p.price || 0) / 100).toFixed(2)}
{p.dateTime && <span style={{ marginLeft: 8, fontSize: 13, color: 'rgba(255,255,255,0.95)' }}>{new Date(p.dateTime).toLocaleString()}</span>}
                                    {p.capacity > 0 && <span style={{ marginLeft: 8, fontSize: 13, color: 'rgba(255,255,255,0.95)' }}>(max {p.capacity})</span>}
                        </div>
                        <button type="button" onClick={() => removePortion(p.id)} style={btnDanger}>Remove</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.95)', margin: 0 }}>No ticket types yet. Add ticket types to sell on the store.</p>
          )}
        </div>
        )}

        {expandedSection === 'merchandise' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)', color: 'rgba(255,255,255,0.95)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Merchandise</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16 }}>Add products to sell on the event store. Price in dollars (e.g. 15.99).</p>
          {productEditing ? (
            <form onSubmit={updateProduct} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Product name" value={productEditing.name} onChange={(e) => setProductEditing((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 15.99)" value={productEditing.price} onChange={(e) => setProductEditing((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={productEditing.description || ''} onChange={(e) => setProductEditing((p) => ({ ...p, description: e.target.value }))} style={inputStyle} />
              <input placeholder="Image URL (optional)" value={productEditing.imageUrl || ''} onChange={(e) => setProductEditing((p) => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => setProductEditing(null)} style={{ ...btnPrimary, background: '#666' }}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={addProduct} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Product name" value={productForm?.name ?? ''} onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 15.99)" value={productForm?.price ?? ''} onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={productForm?.description ?? ''} onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))} style={inputStyle} />
              <input placeholder="Image URL (optional)" value={productForm?.imageUrl ?? ''} onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} />
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add product'}</button>
            </form>
          )}
          {(products?.length ?? 0) > 0 ? (
            <>
              {products.length > 5 && (
                <input
                  type="search"
                  placeholder="Filter products…"
                  value={searchProducts}
                  onChange={(e) => setSearchProducts(e.target.value)}
                  style={{ width: '100%', marginBottom: 12, ...inputStyle }}
                />
              )}
              <ul style={{ listStyle: 'none', padding: 0 }}>
              {filterList(products, searchProducts, (p) => `${p.name || ''} ${p.description || ''}`).map((p) => {
                const key = `product-${p.id}`
                const isOpen = expandedItemIds.has(key)
                return (
                  <li key={p.id} style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      onClick={() => toggleItem(key)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        textAlign: 'left',
                        background: 'var(--ch-gold-light)',
                        color: 'var(--ch-purple-dark)',
                        border: '2px solid var(--ch-gold-dark)',
                        borderRadius: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {p.name} — ${((p.price || 0) / 100).toFixed(2)}
                    </button>
                    {isOpen && (
                      <div style={{ padding: 16, marginTop: 4, background: 'rgba(80,60,120,0.35)', borderRadius: 8, border: '1px solid rgba(201,162,39,0.4)' }}>
                        {p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />}
                        <div style={{ marginBottom: 8 }}>
                          <strong>{p.name}</strong> — ${((p.price || 0) / 100).toFixed(2)}
                          {p.description && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.95)', marginTop: 4 }}>{p.description}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" onClick={() => setProductEditing({ id: p.id, name: p.name, price: String((p.price || 0) / 100), description: p.description || '', imageUrl: p.imageUrl || '' })} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Edit</button>
                          <button type="button" onClick={() => setItemToRemove({ type: 'product', id: p.id, name: p.name })} style={btnDanger}>Remove</button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            </>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.95)', margin: 0 }}>No products yet. Add products to sell on the store.</p>
          )}
        </div>
        )}

        {expandedSection === 'services' && (
        <div style={{ marginTop: 0, padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', backdropFilter: 'blur(8px)', color: 'rgba(255,255,255,0.95)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Services</h3>
          <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16 }}>Add services (e.g. headshots, coaching). Price in dollars.</p>
          {serviceEditing ? (
            <form onSubmit={updateService} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Service name" value={serviceEditing.name} onChange={(e) => setServiceEditing((s) => ({ ...s, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 49.99)" value={serviceEditing.price} onChange={(e) => setServiceEditing((s) => ({ ...s, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={serviceEditing.description || ''} onChange={(e) => setServiceEditing((s) => ({ ...s, description: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => setServiceEditing(null)} style={{ ...btnPrimary, background: '#666' }}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={addService} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Service name" value={serviceForm?.name ?? ''} onChange={(e) => setServiceForm((s) => ({ ...s, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 49.99)" value={serviceForm?.price ?? ''} onChange={(e) => setServiceForm((s) => ({ ...s, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={serviceForm?.description ?? ''} onChange={(e) => setServiceForm((s) => ({ ...s, description: e.target.value }))} style={inputStyle} />
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add service'}</button>
            </form>
          )}
          {(services?.length ?? 0) > 0 ? (
            <>
              {(services?.length ?? 0) > 5 && (
                <input
                  type="search"
                  placeholder="Filter services…"
                  value={searchServices}
                  onChange={(e) => setSearchServices(e.target.value)}
                  style={{ width: '100%', marginBottom: 12, ...inputStyle }}
                />
              )}
              <ul style={{ listStyle: 'none', padding: 0 }}>
              {filteredServices.map((s) => {
                const key = `service-${s.id}`
                const isOpen = expandedItemIds.has(key)
                return (
                  <li key={s.id} style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      onClick={() => toggleItem(key)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        textAlign: 'left',
                        background: 'var(--ch-gold-light)',
                        color: 'var(--ch-purple-dark)',
                        border: '2px solid var(--ch-gold-dark)',
                        borderRadius: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {s.name} — ${((s.price || 0) / 100).toFixed(2)}
                    </button>
                    {isOpen && (
                      <div style={{ padding: 16, marginTop: 4, background: 'rgba(80,60,120,0.35)', borderRadius: 8, border: '1px solid rgba(201,162,39,0.4)' }}>
                        <div style={{ marginBottom: 8 }}>
                          <strong>{s.name}</strong> — ${((s.price || 0) / 100).toFixed(2)}
                          {s.description && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.95)', marginTop: 4 }}>{s.description}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" onClick={() => setServiceEditing({ id: s.id, name: s.name, price: String((s.price || 0) / 100), description: s.description || '' })} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Edit</button>
                          <button type="button" onClick={() => setItemToRemove({ type: 'service', id: s.id, name: s.name })} style={btnDanger}>Remove</button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            </>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.95)', margin: 0 }}>No services yet. Add services to offer on the store.</p>
          )}
        </div>
        )}
      <ConfirmDialog
        open={!!itemToRemove}
        title={itemToRemove ? `Remove ${itemToRemove.type === 'product' ? 'product' : 'service'}?` : ''}
        message={itemToRemove ? `Remove ${itemToRemove.name || 'this item'}? This cannot be undone.` : ''}
        confirmLabel="Remove"
        onConfirm={() => {
          if (itemToRemove?.type === 'product') removeProduct(itemToRemove.id)
          else if (itemToRemove?.type === 'service') removeService(itemToRemove.id)
          setItemToRemove(null)
        }}
        onCancel={() => setItemToRemove(null)}
      />
    </div>
  )
}
