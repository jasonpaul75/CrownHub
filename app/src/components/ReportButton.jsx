import { useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, addDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { gold } from '../theme'

const REASONS = [
  'Inappropriate content',
  'Harassment or bullying',
  'Hate speech or discrimination',
  'Spam',
  'False or misleading information',
  'Impersonation',
  'Intellectual property violation',
  'Other',
]

const btnStyle = {
  padding: '4px 10px',
  background: 'transparent',
  color: 'rgba(255,255,255,0.85)',
  border: '1px solid rgba(255,255,255,0.4)',
  borderRadius: 6,
  fontSize: 12,
  cursor: 'pointer',
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 10001,
  padding: 20,
}

const modalStyle = {
  background: 'linear-gradient(180deg, rgba(40,25,60,0.98) 0%, rgba(25,15,45,0.98) 100%)',
  border: '1px solid rgba(201,162,39,0.4)',
  borderRadius: 16,
  padding: 24,
  maxWidth: 420,
  width: '100%',
}

const lightBtnStyle = {
  ...btnStyle,
  color: '#555',
  borderColor: 'rgba(0,0,0,0.3)',
}

export default function ReportButton({ itemType, itemId, eventId, itemLabel, lightBg }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const isLoggedIn = !!auth.currentUser
  const linkStyle = lightBg ? lightBtnStyle : btnStyle

  async function handleSubmit(e) {
    e.preventDefault()
    if (!isLoggedIn) return
    if (!reason.trim()) {
      setError('Please select a reason.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'reports'), {
        reporterId: auth.currentUser.uid,
        reporterEmail: auth.currentUser.email || '',
        itemType,
        itemId,
        eventId: eventId || null,
        reason: reason.trim(),
        description: (description || '').trim() || null,
        itemLabel: itemLabel || null,
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
      setSubmitted(true)
      setTimeout(() => {
        setOpen(false)
        setSubmitted(false)
        setReason('')
        setDescription('')
      }, 1500)
    } catch (err) {
      setError(err.message || 'Could not submit report.')
    }
    setSubmitting(false)
  }

  if (!isLoggedIn) {
    return (
      <Link
        to={`/login?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`}
        style={{ ...linkStyle, textDecoration: 'none', display: 'inline-block' }}
      >
        Report
      </Link>
    )
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={linkStyle}>
        Report
      </button>
      {open && (
        <div
          style={overlayStyle}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          role="dialog"
          aria-labelledby="report-title"
        >
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 id="report-title" style={{ margin: '0 0 16px 0', fontSize: 18, color: gold }}>
              Report {itemType === 'post' ? 'post' : itemType === 'profile' ? 'profile' : 'listing'}
            </h3>
            {submitted ? (
              <p style={{ color: '#a8e6a8', margin: 0 }}>Thank you. Your report has been submitted. We will review it promptly.</p>
            ) : (
              <form onSubmit={handleSubmit}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  Reason *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  style={{ width: '100%', padding: 10, marginBottom: 16, fontSize: 14, borderRadius: 8, border: '1px solid rgba(255,255,255,0.3)' }}
                >
                  <option value="">Select a reason…</option>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                  Additional details (optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide any relevant context…"
                  rows={3}
                  style={{ width: '100%', padding: 10, marginBottom: 16, fontSize: 14, borderRadius: 8, border: '1px solid rgba(255,255,255,0.3)', resize: 'vertical', boxSizing: 'border-box' }}
                />
                {error && <p style={{ color: '#f08a8a', margin: '0 0 12px 0', fontSize: 14 }}>{error}</p>}
                <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setOpen(false)} style={{ ...btnStyle, padding: '8px 16px' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} style={{ ...btnStyle, background: gold, color: '#1a1428', borderColor: gold, padding: '8px 16px' }}>
                    {submitting ? 'Submitting…' : 'Submit report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
