import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass } from '../theme'

const boxStyle = {
  maxWidth: 420,
  padding: 24,
  ...cardGlass,
  borderRadius: 20,
}

export default function ProfileEdit() {
  const navigate = useNavigate()
  const [role, setRole] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)

  useEffect(() => {
    if (!auth.currentUser) return
    async function load() {
      const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid))
      const userData = userSnap.exists() ? userSnap.data() : {}
      setRole(userData.role || '')
      setPhotoUrl(userData.photoUrl || '')
      if (userData.role === 'director') {
        const privSnap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'profile'))
        const priv = privSnap.exists() ? privSnap.data() : {}
        setFirstName(priv.firstName || userData.firstName || '')
        setLastName(priv.lastName || userData.lastName || '')
        setAddress(priv.address || '')
        setPhoneNumber(priv.phoneNumber || '')
        setDateOfBirth(priv.dateOfBirth || '')
      }
      setLoadingProfile(false)
    }
    load()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)
    try {
      const uid = auth.currentUser.uid
      const userRef = doc(db, 'users', uid)
      const existing = await getDoc(userRef)
      const existingData = existing.exists() ? existing.data() : {}
      const updates = { ...existingData, photoUrl: (photoUrl || '').trim() || null, updatedAt: new Date().toISOString() }
      if (role === 'director') {
        updates.firstName = (firstName || '').trim() || null
        updates.lastName = (lastName || '').trim() || null
      }
      await setDoc(userRef, updates, { merge: true })

      if (role === 'director') {
        const privRef = doc(db, 'users', uid, 'private', 'profile')
        const privExisting = await getDoc(privRef)
        const privData = privExisting.exists() ? privExisting.data() : {}
        await setDoc(privRef, {
          ...privData,
          firstName: (firstName || '').trim() || null,
          lastName: (lastName || '').trim() || null,
          address: (address || '').trim() || null,
          phoneNumber: (phoneNumber || '').trim() || null,
          dateOfBirth: (dateOfBirth || '').trim() || null,
          updatedAt: new Date().toISOString(),
        }, { merge: true })
      }
      navigate(`/user/profile/${uid}`)
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
    setLoading(false)
  }

  if (loadingProfile) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>

  const isDirector = role === 'director'

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundImage: 'url(/user-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div style={boxStyle}>
        <h2 style={{ marginTop: 0, textAlign: 'center', color: 'var(--ch-gold)' }}>Edit profile</h2>
        <form onSubmit={handleSubmit}>
          {isDirector && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>First name</label>
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Last name</label>
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Address</label>
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Phone number</label>
                <input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone number" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Date of birth</label>
                <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} placeholder="YYYY-MM-DD" className="ch-input" />
              </div>
            </>
          )}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Profile photo URL</label>
            <input type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://..." className="ch-input" />
          </div>
          <button type="submit" disabled={loading} className="ch-btn" style={{ width: '100%' }}>
            {loading ? 'Saving…' : 'Save'}
          </button>
        </form>
        <button onClick={() => navigate('/user')} style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline' }}>
          Cancel
        </button>
        {message && (
          <p style={{ marginTop: 16, padding: 12, background: 'rgba(240,100,100,0.3)', color: '#fff', borderRadius: 12, fontSize: 14 }}>{message}</p>
        )}
      </div>
    </div>
  )
}
