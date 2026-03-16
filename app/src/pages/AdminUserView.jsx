import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { cardGlass } from '../theme'

const boxStyle = { padding: 24, ...cardGlass, borderRadius: 20, marginBottom: 24 }

export default function AdminUserView() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [storeItems, setStoreItems] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('profile')

  useEffect(() => {
    async function load() {
      if (!userId) return
      setLoading(true)
      try {
        const [userSnap, privSnap, storeSnap, eventsSnap] = await Promise.all([
          getDoc(doc(db, 'users', userId)),
          getDoc(doc(db, 'users', userId, 'private', 'profile')),
          getDocs(collection(db, 'users', userId, 'storeItems')),
          getDocs(query(collection(db, 'events'), where('directorId', '==', userId))),
        ])
        const userData = userSnap.exists ? { id: userSnap.id, ...userSnap.data() } : null
        const priv = privSnap.exists ? privSnap.data() : {}
        if (userData) {
          setUser({ ...userData, ...priv, firstName: userData.firstName || priv.firstName, lastName: userData.lastName || priv.lastName })
        } else {
          setUser(null)
        }
        setStoreItems(storeSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setEvents(eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')))
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: 'rgba(255,255,255,0.9)' }}>Loading…</p>
      </div>
    )
  }
  if (!user) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: 'rgba(255,255,255,0.9)' }}>User not found.</p>
        <button onClick={() => navigate('/admin')} style={{ padding: '8px 16px', background: '#e8e8e8', color: '#1a1a2e', border: '1px solid #ccc', borderRadius: 8, cursor: 'pointer', marginTop: 16 }}>
          Back to Admin
        </button>
      </div>
    )
  }

  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'store', label: 'Store' },
    { id: 'events', label: 'Events' },
  ]

  return (
    <div style={{ padding: 24, maxWidth: 800 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <button
          onClick={() => navigate('/admin')}
          style={{ padding: '8px 16px', background: '#e8e8e8', color: '#1a1a2e', border: '1px solid #ccc', borderRadius: 8, cursor: 'pointer' }}
        >
          ← Back to Admin
        </button>
        <h1 style={{ color: '#fff', margin: 0 }}>View user: {user.username || user.email || userId}</h1>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '10px 20px',
              background: activeTab === t.id ? '#c9a227' : 'rgba(255,255,255,0.2)',
              color: activeTab === t.id ? '#1a1a2e' : '#fff',
              border: '1px solid rgba(201,162,39,0.5)',
              borderRadius: 8,
              cursor: 'pointer',
              fontWeight: activeTab === t.id ? 600 : 400,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div style={boxStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Profile</h2>
          <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse' }}>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)', width: 140 }}>Username</td><td style={{ padding: '10px 0', color: '#fff' }}>{user.username || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Email</td><td style={{ padding: '10px 0', color: '#fff' }}>{user.email || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Name</td><td style={{ padding: '10px 0', color: '#fff' }}>{[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Role</td><td style={{ padding: '10px 0', color: '#fff', textTransform: 'capitalize' }}>{user.role || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Address</td><td style={{ padding: '10px 0', color: '#fff' }}>{user.address || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Phone</td><td style={{ padding: '10px 0', color: '#fff' }}>{user.phoneNumber || '—'}</td></tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}><td style={{ padding: '10px 0', color: 'rgba(255,255,255,0.7)' }}>Date of birth</td><td style={{ padding: '10px 0', color: '#fff' }}>{user.dateOfBirth || '—'}</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: 16, fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
            <Link to={`/user/profile/${userId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#c9a227' }}>Open profile page in new tab</Link>
            {user.role === 'vendor' && (
              <> · <Link to={`/user/store/${userId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#c9a227' }}>Open store</Link></>
            )}
          </p>
        </div>
      )}

      {activeTab === 'store' && (
        <div style={boxStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Store / Marketplace items</h2>
          {storeItems.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No store items.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 20, color: 'rgba(255,255,255,0.95)' }}>
              {storeItems.map((it) => (
                <li key={it.id} style={{ marginBottom: 8 }}>
                  <strong>{it.name || it.title || 'Untitled'}</strong>
                  {it.priceCents != null && <span style={{ marginLeft: 8 }}>${(it.priceCents / 100).toFixed(2)}</span>}
                </li>
              ))}
            </ul>
          )}
          <p style={{ marginTop: 16, fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
            <Link to={`/user/store/${userId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#c9a227' }}>Open store in new tab</Link>
          </p>
        </div>
      )}

      {activeTab === 'events' && (
        <div style={boxStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Events (as director)</h2>
          {events.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No events as director.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 20, color: 'rgba(255,255,255,0.95)' }}>
              {events.map((ev) => (
                <li key={ev.id} style={{ marginBottom: 8 }}>
                  <Link to={`/director/event/${ev.id}`} target="_blank" rel="noopener noreferrer" style={{ color: '#c9a227' }}>
                    {ev.name || 'Untitled'}
                  </Link>
                  {ev.date && <span style={{ marginLeft: 8, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{ev.date}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
