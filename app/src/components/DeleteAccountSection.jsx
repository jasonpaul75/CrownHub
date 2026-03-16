import { useState } from 'react'
import { auth, functions, httpsCallable } from '../firebase'
import { signOut } from 'firebase/auth'
import { btnDanger } from '../theme'

const CONFIRM_TEXT = 'DELETE'

export default function DeleteAccountSection() {
  const [confirmValue, setConfirmValue] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    if (confirmValue !== CONFIRM_TEXT) {
      setError(`Type ${CONFIRM_TEXT} to confirm.`)
      return
    }
    setError('')
    setDeleting(true)
    try {
      const deleteAccount = httpsCallable(functions, 'deleteUserAccount')
      await deleteAccount({})
      // Cloud Function deletes Auth user - we'll be signed out automatically.
      // Sign out locally in case there's a delay.
      await signOut(auth)
      window.location.href = '/'
    } catch (err) {
      setError(err.message || 'Could not delete account. Please try again or contact support.')
      setDeleting(false)
    }
  }

  return (
    <div
      style={{
        padding: 24,
        marginTop: 24,
        background: 'rgba(180, 0, 0, 0.15)',
        borderRadius: 16,
        border: '1px solid rgba(200, 80, 80, 0.5)',
      }}
    >
      <h2 style={{ margin: '0 0 12px 0', fontSize: 18, color: '#f08a8a' }}>Delete account</h2>
      <p style={{ margin: '0 0 16px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
        Permanently delete your account and personal data. This cannot be undone. Your username will become available for others. Events you created (if director) will remain but show as unassigned.
      </p>
      <p style={{ margin: '0 0 12px 0', fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
        Type <strong style={{ color: '#f08a8a' }}>{CONFIRM_TEXT}</strong> to confirm:
      </p>
      <input
        type="text"
        value={confirmValue}
        onChange={(e) => setConfirmValue(e.target.value)}
        placeholder={CONFIRM_TEXT}
        style={{
          width: '100%',
          maxWidth: 200,
          padding: 10,
          fontSize: 14,
          border: '1px solid rgba(255,255,255,0.3)',
          borderRadius: 8,
          marginBottom: 12,
          background: 'rgba(0,0,0,0.2)',
          color: '#fff',
        }}
      />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting || confirmValue !== CONFIRM_TEXT}
          style={{
            ...btnDanger,
            padding: '10px 20px',
            opacity: confirmValue !== CONFIRM_TEXT ? 0.5 : 1,
            cursor: confirmValue !== CONFIRM_TEXT ? 'not-allowed' : 'pointer',
          }}
        >
          {deleting ? 'Deleting…' : 'Permanently delete my account'}
        </button>
      </div>
      {error && <p style={{ marginTop: 12, color: '#f08a8a', fontSize: 14 }}>{error}</p>}
    </div>
  )
}
