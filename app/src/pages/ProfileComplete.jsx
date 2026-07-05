import { useState, useEffect, useMemo } from 'react'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { cardGlass } from '../theme'
import { getAgeYears, getEligibilityStatus } from '../lib/ageEligibility'
import { VENDOR_BUSINESS_TYPES } from '../lib/vendorBusinessTypes'

const boxStyle = {
  maxWidth: 420,
  padding: 24,
  ...cardGlass,
  borderRadius: 20,
}

export default function ProfileComplete() {
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [isDirector, setIsDirector] = useState(false)
  const [isVendor, setIsVendor] = useState(false)
  const [businessLegalName, setBusinessLegalName] = useState('')
  const [businessAddress, setBusinessAddress] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [parentalConsent, setParentalConsent] = useState(false)

  const age = useMemo(() => getAgeYears((dateOfBirth || '').trim()), [dateOfBirth])
  const eligibilityStatus = useMemo(() => getEligibilityStatus(age), [age])
  const showParentalConsent = eligibilityStatus === 'needs_consent'
  const isUnderAge = eligibilityStatus === 'under_min'

  useEffect(() => {
    if (!auth.currentUser?.uid) return
    getDoc(doc(db, 'users', auth.currentUser.uid)).then((snap) => {
      if (snap.exists()) {
        const d = snap.data()
        setIsDirector(d.role === 'director')
        setIsVendor(d.role === 'vendor')
        setUsername(d.username || '')
        setPhotoUrl(d.photoUrl || '')
        setBusinessLegalName(d.businessLegalName || '')
        setBusinessAddress(d.businessAddress || '')
        setBusinessType(d.businessType || '')
      }
    })
    getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'profile')).then((snap) => {
      if (snap.exists()) {
        const p = snap.data()
        setFirstName(p.firstName || '')
        setLastName(p.lastName || '')
        setAddress(p.address || '')
        setPhoneNumber(p.phoneNumber || '')
        setDateOfBirth(p.dateOfBirth || '')
      }
    }).catch(() => {})
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)
    const usernameTrim = (username || '').trim()
    const firstNameTrim = (firstName || '').trim()
    const lastNameTrim = (lastName || '').trim()
    const addressTrim = (address || '').trim()
    const phoneTrim = (phoneNumber || '').trim()
    const dobTrim = (dateOfBirth || '').trim()
    if (!usernameTrim || !firstNameTrim || !lastNameTrim) {
      setMessage('Username, first name, and last name are required.')
      setLoading(false)
      return
    }
    if (!dobTrim) {
      setMessage('Date of birth is required.')
      setLoading(false)
      return
    }
    const ageYears = getAgeYears(dobTrim)
    const status = getEligibilityStatus(ageYears)
    if (status === 'under_min') {
      setMessage('You must be at least 13 years old to use Crown Hub.')
      setLoading(false)
      return
    }
    if (status === 'needs_consent' && !parentalConsent) {
      setMessage('If you are under 16, a parent or guardian must consent to your use of Crown Hub.')
      setLoading(false)
      return
    }
    if (isDirector && (!addressTrim || !phoneTrim)) {
      setMessage('Address and phone number are required for directors.')
      setLoading(false)
      return
    }
    const businessLegalTrim = (businessLegalName || '').trim()
    const businessAddrTrim = (businessAddress || '').trim()
    const businessTypeTrim = (businessType || '').trim()
    if (isVendor && (!businessLegalTrim || !businessAddrTrim || !businessTypeTrim)) {
      setMessage('Legal business name, address, and business type are required for vendors.')
      setLoading(false)
      return
    }
    const usernameKey = usernameTrim.toLowerCase().replace(/\s+/g, '')
    if (usernameKey.length < 2) {
      setMessage('Username must be at least 2 characters.')
      setLoading(false)
      return
    }
    try {
      const existing = await getDoc(doc(db, 'usernames', usernameKey))
      if (existing.exists() && existing.data().userId !== auth.currentUser?.uid) {
        setMessage('That username is already taken.')
        setLoading(false)
        return
      }
      const userRef = doc(db, 'users', auth.currentUser.uid)
      const existingUser = await getDoc(userRef)
      const existingData = existingUser.exists() ? existingUser.data() : {}
      const updateData = {
        ...existingData,
        username: usernameTrim,
        firstName: firstNameTrim,
        lastName: lastNameTrim,
        profileComplete: true,
        photoUrl: (photoUrl || '').trim() || null,
        updatedAt: new Date().toISOString(),
      }
      if (isVendor) {
        const blTrim = (businessLegalName || '').trim()
        const baTrim = (businessAddress || '').trim()
        const btTrim = (businessType || '').trim()
        updateData.businessLegalName = blTrim
        updateData.businessAddress = baTrim
        updateData.businessType = btTrim
      }
      await setDoc(userRef, updateData, { merge: true })
      const privData = {
        firstName: firstNameTrim,
        lastName: lastNameTrim,
        address: isDirector ? (addressTrim || null) : null,
        phoneNumber: isDirector ? (phoneTrim || null) : null,
        dateOfBirth: dobTrim || null,
      }
      if (status === 'needs_consent' && parentalConsent) {
        privData.parentalConsentAt = new Date().toISOString()
      }
      await setDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'profile'), privData)
      await setDoc(doc(db, 'usernames', usernameKey), { userId: auth.currentUser.uid })
      window.location.href = '/'
    } catch (err) {
      setMessage(err.message || 'Could not save profile.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundImage: 'url(/login-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div style={boxStyle}>
        <h2 style={{ marginTop: 0, textAlign: 'center', color: 'var(--ch-gold)' }}>Complete your profile</h2>
        <p style={{ color: 'rgba(255,255,255,0.85)', marginBottom: 24, textAlign: 'center' }}>
          {isDirector ? 'Directors: username, name, address, phone, and date of birth are required.' : isVendor ? 'Vendors: username, name, business info, and date of birth are required.' : 'Username, first name, last name, and date of birth are required. You must be at least 13. Users under 16 need parental consent.'}
        </p>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-username" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Username</label>
            <input
              id="profile-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Unique display name"
              minLength={2}
              className="ch-input"
              aria-invalid={!!message && (message.includes('Username') || message.includes('username'))}
              aria-describedby={message ? 'profilecomplete-message' : undefined}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-firstname" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>First name</label>
            <input
              id="profile-firstname"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              placeholder="First name"
              className="ch-input"
              aria-invalid={!!message && message.includes('first name')}
              aria-describedby={message ? 'profilecomplete-message' : undefined}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-lastname" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Last name</label>
            <input
              id="profile-lastname"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              placeholder="Last name"
              className="ch-input"
              aria-invalid={!!message && message.includes('last name')}
              aria-describedby={message ? 'profilecomplete-message' : undefined}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-dob" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Date of birth</label>
            <input
              id="profile-dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => { setDateOfBirth(e.target.value); setParentalConsent(false); }}
              required
              className="ch-input"
              aria-invalid={!!message && (message.includes('13') || message.includes('Date of birth'))}
              aria-describedby={message ? 'profilecomplete-message' : undefined}
            />
            {isUnderAge && (dateOfBirth || '').trim() && (
              <p style={{ margin: '8px 0 0 0', fontSize: 13, color: 'rgba(255,180,180,0.95)' }}>You must be at least 13 years old to use Crown Hub.</p>
            )}
          </div>
          {showParentalConsent && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
                <input type="checkbox" checked={parentalConsent} onChange={(e) => setParentalConsent(e.target.checked)} style={{ marginTop: 4, flexShrink: 0 }} />
                <span>My parent or guardian has consented to my use of Crown Hub.</span>
              </label>
            </div>
          )}
          {isDirector && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-address" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Address</label>
                <input id="profile-address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} required placeholder="Street address, city, state, zip" className="ch-input" aria-invalid={!!message && message.includes('Address')} aria-describedby={message ? 'profilecomplete-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-phone" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Phone number</label>
                <input id="profile-phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required placeholder="Phone number" className="ch-input" aria-invalid={!!message && message.includes('phone')} aria-describedby={message ? 'profilecomplete-message' : undefined} />
              </div>
            </>
          )}
          {isVendor && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-business-name" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Legal business name</label>
                <input id="profile-business-name" type="text" value={businessLegalName} onChange={(e) => setBusinessLegalName(e.target.value)} required placeholder="Official business name" className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'profilecomplete-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-business-address" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Business address</label>
                <input id="profile-business-address" type="text" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} required placeholder="Street address, city, state, zip" className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'profilecomplete-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-business-type" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Business type</label>
                <select id="profile-business-type" value={businessType} onChange={(e) => setBusinessType(e.target.value)} required className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'profilecomplete-message' : undefined}>
                  <option value="">Select type</option>
                  {VENDOR_BUSINESS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-photourl" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Profile photo URL (optional)</label>
            <input
              id="profile-photourl"
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="ch-input"
            />
          </div>
          <button type="submit" disabled={loading || isUnderAge || (showParentalConsent && !parentalConsent) || (isVendor && (!businessLegalName?.trim() || !businessAddress?.trim() || !businessType?.trim()))} className="ch-btn" style={{ width: '100%' }}>
            {loading ? 'Saving…' : 'Save and continue'}
          </button>
        </form>
        <button
          onClick={() => signOut(auth)}
          style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Sign out
        </button>
        {message && (
          <p role="alert" id="profilecomplete-message" style={{ marginTop: 16, padding: 12, background: message.includes('Could not') || message.includes('taken') ? 'rgba(240,100,100,0.3)' : 'rgba(100,200,100,0.3)', color: '#fff', borderRadius: 12, fontSize: 14 }}>{message}</p>
        )}
      </div>
    </div>
  )
}
