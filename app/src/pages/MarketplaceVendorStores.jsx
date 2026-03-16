import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { cardGlass, goldLight } from '../theme'
import { getBusinessTypeLabel } from '../lib/vendorBusinessTypes'

const STORE_SVG = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

export default function MarketplaceVendorStores() {
  const navigate = useNavigate()
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const boxStyle = { maxWidth: 640, width: '100%', margin: '0 auto 24px', padding: 24, ...cardGlass, borderRadius: 20, boxSizing: 'border-box' }

  useEffect(() => {
    setLoadError(null)
    setLoading(true)
    getDocs(query(collection(db, 'users'), where('role', '==', 'vendor')))
      .then((snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        list.sort((a, b) => (a.username || '').localeCompare(b.username || ''))
        setVendors(list)
      })
      .catch((e) => {
        setLoadError(e?.message || 'Could not load vendors.')
        setVendors([])
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div style={{ maxWidth: 800, width: '100%' }}>
      <button
        onClick={() => navigate('/user/marketplace')}
        style={{ position: 'fixed', top: 'calc(64px + env(safe-area-inset-top))', left: 'max(12px, env(safe-area-inset-left))', zIndex: 99998, padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}
      >
        ← Marketplace
      </button>

      <div style={{ ...boxStyle, marginTop: 44 }}>
        <h1 style={{ margin: '0 0 8px', fontSize: 24, color: goldLight, fontWeight: 700 }}>Vendor Stores</h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Browse verified vendor profiles and their marketplace stores.</p>
      </div>

      {loading ? (
        <div style={{ ...boxStyle, textAlign: 'center', color: 'rgba(255,255,255,0.9)' }}>Loading…</div>
      ) : loadError ? (
        <div style={boxStyle}>
          <p style={{ margin: '0 0 12px', color: '#ff9c9c' }}>{loadError}</p>
          <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', background: goldLight, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Try again</button>
        </div>
      ) : vendors.length === 0 ? (
        <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>No vendor profiles yet. Vendors can sign up and create a store from the Marketplace.</p></div>
      ) : (
        <div style={{ padding: '0 24px 24px', maxWidth: 640, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          {vendors.map((v) => (
            <Link key={v.id} to={`/user/profile/${v.id}`} style={{ textDecoration: 'none' }}>
              <div style={{ background: 'rgba(26,20,40,0.5)', borderRadius: 14, border: '1px solid rgba(201,162,39,0.2)', overflow: 'hidden', cursor: 'pointer', padding: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  {v.photoUrl ? (
                    <img src={v.photoUrl} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', marginBottom: 12 }} />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(201,162,39,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, fontSize: 24, color: goldLight }}>
                      {(v.username || '?')[0].toUpperCase()}
                    </div>
                  )}
                  <strong style={{ color: '#fff', fontSize: 15 }}>@{v.username}</strong>
                  {v.businessLegalName && (
                    <span style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>{v.businessLegalName}</span>
                  )}
                  {v.businessType && (
                    <span style={{ display: 'block', fontSize: 12, color: goldLight, marginTop: 4 }}>{getBusinessTypeLabel(v.businessType)}</span>
                  )}
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
                    {STORE_SVG}
                    View store
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
