import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { doc, getDoc, getDocs, collection, query, where, updateDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage, functions, httpsCallable } from '../firebase'
import { cardGlass, gold, goldLight, fontSerif, fontSans, btnPrimary } from '../theme'
import { useToast } from '../context/ToastContext'
import SkeletonLoader from '../components/SkeletonLoader'
import { getErrorMessage } from '../errorMessages'

export default function ContestantEventDetail() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const uid = auth.currentUser?.uid
  const userEmail = (auth.currentUser?.email || '').trim().toLowerCase()

  const [event, setEvent] = useState(null)
  const [contestant, setContestant] = useState(null)
  const [divisions, setDivisions] = useState([])
  const [registration, setRegistration] = useState(null)
  const [loading, setLoading] = useState(true)
  const [claiming, setClaiming] = useState(false)
  const [claimError, setClaimError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editName, setEditName] = useState('')
  const [editPhotoUrl, setEditPhotoUrl] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editVideoUrl, setEditVideoUrl] = useState('')

  useEffect(() => {
    if (!eventId || !uid) return
    async function load() {
      try {
        const qUser = query(collection(db, 'events', eventId, 'contestants'), where('userId', '==', uid))
        const qEmail = userEmail
          ? query(collection(db, 'events', eventId, 'contestants'), where('email', '==', userEmail))
          : null
        const qSignUp = userEmail
          ? query(collection(db, 'events', eventId, 'contestants'), where('signUpEmail', '==', userEmail))
          : null

        const [eventSnap, divisionsSnap, byUserSnap, byEmailSnap, bySignUpSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDocs(collection(db, 'events', eventId, 'divisions')),
          getDocs(qUser),
          qEmail ? getDocs(qEmail) : Promise.resolve({ docs: [] }),
          qSignUp ? getDocs(qSignUp) : Promise.resolve({ docs: [] }),
        ])

        const eventData = eventSnap.exists() ? { id: eventSnap.id, ...eventSnap.data() } : null
        setEvent(eventData)
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))

        const merged = new Map()
        for (const d of [...byUserSnap.docs, ...byEmailSnap.docs, ...bySignUpSnap.docs]) {
          merged.set(d.id, d)
        }
        const contestants = [...merged.values()].map((d) => ({ id: d.id, ...d.data() }))
        const mine = contestants.find((c) => c.userId === uid)
        const byEmail = contestants.find(
          (c) =>
            !c.userId &&
            userEmail &&
            ((c.email || c.signUpEmail || '').trim().toLowerCase() === userEmail)
        )

        if (mine) {
          setContestant(mine)
          if (mine.registrationId) {
            const r = await getDoc(doc(db, 'events', eventId, 'registrations', mine.registrationId))
            setRegistration(r.exists() ? r.data() : null)
          }
        } else if (byEmail) {
          setContestant(byEmail)
        }
      } catch (e) {
        console.error('Load contestant event:', e)
      }
      setLoading(false)
    }
    load()
  }, [eventId, uid, userEmail])

  useEffect(() => {
    if (contestant) {
      setEditName(contestant.name || '')
      setEditPhotoUrl(contestant.photoUrl || '')
      setEditBio(contestant.bio || '')
      setEditVideoUrl(contestant.videoUrl || '')
    }
  }, [contestant])

  async function handleClaim() {
    if (!contestant || contestant.userId) return
    setClaiming(true)
    setClaimError('')
    try {
      const link = httpsCallable(functions, 'linkContestantToPortal')
      await link({ eventId, contestantId: contestant.id })
      setContestant((c) => (c ? { ...c, userId: uid } : null))
      showToast('Profile linked!')
    } catch (err) {
      setClaimError(getErrorMessage(err, 'Could not link profile.'))
    }
    setClaiming(false)
  }

  async function handleSaveProfile(e) {
    e.preventDefault()
    if (!contestant || contestant.userId !== uid) return
    setSaving(true)
    try {
      const updates = {}
      if (editName.trim() !== (contestant.name || '')) updates.name = editName.trim()
      if (editPhotoUrl.trim() !== (contestant.photoUrl || '')) updates.photoUrl = editPhotoUrl.trim() || null
      if (editBio.trim() !== (contestant.bio || '')) updates.bio = editBio.trim() || null
      if (editVideoUrl.trim() !== (contestant.videoUrl || '')) updates.videoUrl = editVideoUrl.trim() || null
      if (Object.keys(updates).length > 0) {
        await updateDoc(doc(db, 'events', eventId, 'contestants', contestant.id), updates)
        setContestant((c) => ({ ...c, ...updates }))
        showToast('Profile updated.')
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save.'), 'error')
    }
    setSaving(false)
  }

  async function handlePhotoUpload(file) {
    if (!file || !contestant || contestant.userId !== uid) return
    setUploading(true)
    try {
      const ext = (file.name || '').split('.').pop() || 'jpg'
      const path = `events/${eventId}/contestants/${contestant.id}/headshot.${ext}`
      const storageRef = ref(storage, path)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestant.id), { photoUrl: url })
      setContestant((c) => ({ ...c, photoUrl: url }))
      setEditPhotoUrl(url)
      showToast('Photo uploaded.')
    } catch (err) {
      showToast(getErrorMessage(err, 'Upload failed.'), 'error')
    }
    setUploading(false)
  }

  if (loading || !event) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <SkeletonLoader lines={8} />
      </div>
    )
  }

  const isLinked = contestant?.userId === uid
  const needsClaim = contestant && !isLinked && userEmail

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', fontFamily: fontSans }}>
      <button
        onClick={() => navigate('/contestant')}
        style={{
          marginBottom: 20,
          padding: '8px 0',
          background: 'transparent',
          border: 'none',
          color: goldLight,
          cursor: 'pointer',
          fontSize: 14,
          textDecoration: 'underline',
        }}
      >
        ← Back to my events
      </button>

      <h1 style={{ fontFamily: fontSerif, fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 24 }}>
        {event.name}
      </h1>
      <p style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>
        {event.date} • {event.location}
      </p>

      {!contestant ? (
        <div style={{ ...cardGlass, padding: 24, marginBottom: 24 }}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
            You&apos;re not registered as a contestant for this event. If a director added you, check your email for the registration link.
          </p>
          <Link to={`/e/${eventId}`} style={{ ...btnPrimary, marginTop: 16, display: 'inline-block', textDecoration: 'none' }}>
            View event store
          </Link>
        </div>
      ) : needsClaim ? (
        <div style={{ ...cardGlass, padding: 24, marginBottom: 24 }}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)' }}>
            We found a contestant profile for <strong>{userEmail}</strong>. Link it to your account to update your profile and pay fees.
          </p>
          {claimError && <p style={{ margin: '0 0 12px 0', color: '#e57373', fontSize: 14 }}>{claimError}</p>}
          <button onClick={handleClaim} disabled={claiming} className="ch-btn-dark">
            {claiming ? 'Linking…' : 'Link my profile'}
          </button>
        </div>
      ) : (
        <>
          <div style={{ ...cardGlass, padding: 24, marginBottom: 24 }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 600, color: gold }}>Profile</h2>
            <form onSubmit={handleSaveProfile}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: 16,
                    border: 'none',
                    borderRadius: 10,
                    background: '#fff',
                    color: '#333',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Photo URL</label>
                <input
                  type="url"
                  value={editPhotoUrl}
                  onChange={(e) => setEditPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: 16,
                    border: 'none',
                    borderRadius: 10,
                    background: '#fff',
                    color: '#333',
                    boxSizing: 'border-box',
                  }}
                />
                <p style={{ margin: '8px 0 0 0', fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                  Or upload a photo:
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
                  disabled={uploading}
                  style={{ marginTop: 8, fontSize: 14 }}
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Bio (shown on public profile)</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="A short bio for your public profile..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: 16,
                    border: 'none',
                    borderRadius: 10,
                    background: '#fff',
                    color: '#333',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Video URL (YouTube or Vimeo)</label>
                <input
                  type="url"
                  value={editVideoUrl}
                  onChange={(e) => setEditVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/... or https://vimeo.com/..."
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: 16,
                    border: 'none',
                    borderRadius: 10,
                    background: '#fff',
                    color: '#333',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <button type="submit" disabled={saving} className="ch-btn-dark">
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </form>
            {(contestant.photoUrl || editPhotoUrl) && (
              <div style={{ marginTop: 16 }}>
                <img
                  src={contestant.photoUrl || editPhotoUrl}
                  alt="Headshot"
                  style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 12, border: '2px solid rgba(255,255,255,0.3)' }}
                />
              </div>
            )}
          </div>

          <div style={{ ...cardGlass, padding: 24, marginBottom: 24 }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 600, color: gold }}>Requirements</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, color: 'rgba(255,255,255,0.9)' }}>
                <span style={{ color: (contestant.photoUrl ? '#4ade80' : 'rgba(255,255,255,0.5)') }}>{(contestant.photoUrl ? '✓' : '○')}</span>
                Photo uploaded
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, color: 'rgba(255,255,255,0.9)' }}>
                <span style={{ color: (registration?.paymentStatus === 'prepaid' || registration?.paymentStatus === 'paid' ? '#4ade80' : 'rgba(255,255,255,0.5)') }}>
                  {(registration?.paymentStatus === 'prepaid' || registration?.paymentStatus === 'paid' ? '✓' : '○')}
                </span>
                Fee paid {registration?.paymentStatus === 'pending' && `($${((registration?.invoiceCents || 0) / 100).toFixed(2)} due)`}
              </li>
              {contestant.divisionId && (
                <li style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, color: 'rgba(255,255,255,0.9)' }}>
                  <span style={{ color: '#4ade80' }}>✓</span>
                  Division: {divisions.find((d) => d.id === contestant.divisionId)?.name || contestant.divisionId}
                </li>
              )}
            </ul>
          </div>

          {event.publicStoreEnabled !== false && (
            <div style={{ ...cardGlass, padding: 24 }}>
              <h2 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 600, color: gold }}>Pay fees</h2>
              <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
                Complete your registration and pay any fees in the event store.
              </p>
              <Link to={`/e/${eventId}`} style={{ ...btnPrimary, display: 'inline-block', textDecoration: 'none' }}>
                Open event store →
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}
