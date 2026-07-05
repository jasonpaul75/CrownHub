import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass } from '../theme'
import { useToast } from '../context/ToastContext'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { useDraftRecovery } from '../hooks/useDraftRecovery'
import UnsavedChangesPrompt from '../components/UnsavedChangesPrompt'
import DraftRecoveryPrompt from '../components/DraftRecoveryPrompt'

const boxStyle = {
  maxWidth: 420,
  padding: 24,
  ...cardGlass,
  borderRadius: 20,
}

export default function ProfileEdit() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [role, setRole] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [initialValues, setInitialValues] = useState(null)

  const isDirty = initialValues != null && (
    firstName !== initialValues.firstName ||
    lastName !== initialValues.lastName ||
    address !== initialValues.address ||
    phoneNumber !== initialValues.phoneNumber ||
    dateOfBirth !== initialValues.dateOfBirth ||
    photoUrl !== initialValues.photoUrl
  )
  const { blocker } = useUnsavedChanges(isDirty)
  const formState = { firstName, lastName, address, phoneNumber, dateOfBirth, photoUrl }
  const { showResumePrompt, resumeDraft, discardDraft, clearDraft } = useDraftRecovery(
    'profile-edit',
    formState,
    isDirty,
    (draft) => {
      setFirstName(draft.firstName ?? '')
      setLastName(draft.lastName ?? '')
      setAddress(draft.address ?? '')
      setPhoneNumber(draft.phoneNumber ?? '')
      setDateOfBirth(draft.dateOfBirth ?? '')
      setPhotoUrl(draft.photoUrl ?? '')
    },
    undefined
  )

  useEffect(() => {
    if (!auth.currentUser) return
    async function load() {
      const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid))
      const userData = userSnap.exists() ? userSnap.data() : {}
      setRole(userData.role || '')
      setPhotoUrl(userData.photoUrl || '')
      let fName = '', lName = '', addr = '', phone = '', dob = ''
      if (userData.role === 'director') {
        const privSnap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'profile'))
        const priv = privSnap.exists() ? privSnap.data() : {}
        fName = priv.firstName || userData.firstName || ''
        lName = priv.lastName || userData.lastName || ''
        addr = priv.address || ''
        phone = priv.phoneNumber || ''
        dob = priv.dateOfBirth || ''
        setFirstName(fName)
        setLastName(lName)
        setAddress(addr)
        setPhoneNumber(phone)
        setDateOfBirth(dob)
      }
      setInitialValues({
        firstName: fName,
        lastName: lName,
        address: addr,
        phoneNumber: phone,
        dateOfBirth: dob,
        photoUrl: userData.photoUrl ?? '',
      })
      setLoadingProfile(false)
    }
    load()
  }, [])

  function validatePhotoUrl(url) {
    const trimmed = (url || '').trim()
    if (!trimmed) return null
    try {
      const u = new URL(trimmed)
      if (!['http:', 'https:'].includes(u.protocol)) return 'URL must start with http:// or https://'
      return null
    } catch {
      return 'Enter a valid URL (e.g. https://...)'
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    const photoErr = validatePhotoUrl(photoUrl)
    setFieldErrors((prev) => ({ ...prev, photoUrl: photoErr || undefined }))
    if (photoErr) {
      setLoading(false)
      return
    }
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
      clearDraft()
      showToast('Profile saved.')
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
      <UnsavedChangesPrompt blocker={blocker} />
      <div style={boxStyle}>
        <h2 style={{ marginTop: 0, textAlign: 'center', color: 'var(--ch-gold)' }}>Edit profile</h2>
        {showResumePrompt && (
          <DraftRecoveryPrompt onResume={resumeDraft} onDiscard={discardDraft} />
        )}
        <form onSubmit={handleSubmit}>
          {isDirector && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-firstname" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>First name</label>
                <input id="profile-firstname" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-lastname" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Last name</label>
                <input id="profile-lastname" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-address" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Address</label>
                <input id="profile-address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-phone" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Phone number</label>
                <input id="profile-phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone number" className="ch-input" />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="profile-dob" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Date of birth</label>
                <input id="profile-dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} placeholder="YYYY-MM-DD" className="ch-input" />
              </div>
            </>
          )}
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="profile-photourl" style={{ display: 'block', marginBottom: 6, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Profile photo URL</label>
            <input
              id="profile-photourl"
              type="url"
              value={photoUrl}
              onChange={(e) => {
                setPhotoUrl(e.target.value)
                if (fieldErrors.photoUrl) setFieldErrors((prev) => ({ ...prev, photoUrl: null }))
              }}
              onBlur={() => setFieldErrors((prev) => ({ ...prev, photoUrl: validatePhotoUrl(photoUrl) }))}
              placeholder="https://..."
              className="ch-input"
              style={fieldErrors.photoUrl ? { borderColor: '#e57373', boxShadow: '0 0 0 1px #e57373' } : {}}
            />
            {fieldErrors.photoUrl && (
              <p role="alert" style={{ marginTop: 4, fontSize: 13, color: '#e57373' }}>{fieldErrors.photoUrl}</p>
            )}
          </div>
          <button type="submit" disabled={loading} className="ch-btn" style={{ width: '100%' }}>
            {loading ? 'Saving…' : 'Save'}
          </button>
        </form>
        <button onClick={() => navigate('/user')} style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline' }}>
          Cancel
        </button>
        {message && (
          <p role="alert" id="profile-edit-message" style={{ marginTop: 16, padding: 12, background: 'rgba(240,100,100,0.3)', color: '#fff', borderRadius: 12, fontSize: 14 }}>{message}</p>
        )}
      </div>
    </div>
  )
}
