import { useState } from 'react'
import { Link } from 'react-router-dom'
import { auth, functions, httpsCallable } from '../firebase'
import { gold, goldLight, cardGlass } from '../theme'

export default function DirectorContactSupport() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)

  const userEmail = auth.currentUser?.email || ''
  const userName = auth.currentUser?.displayName || ''

  async function handleSubmit(e) {
    e.preventDefault()
    setSending(true)
    setResult(null)
    try {
      const sendSupport = httpsCallable(functions, 'sendSupportRequest')
      await sendSupport({
        name: (form.name || userName || '').trim() || 'Director',
        email: (form.email || userEmail || '').trim(),
        message: (form.message || '').trim(),
      })
      setResult({ success: true, msg: 'Your message was sent. We will get back to you soon.' })
      setForm({ name: '', email: '', message: '' })
    } catch (err) {
      setResult({ success: false, msg: err.message || 'Could not send. Please try again or email us directly.' })
    }
    setSending(false)
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 560, margin: '0 auto', textAlign: 'left', fontFamily: "'Outfit', sans-serif" }}>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 'clamp(1.5rem, 4vw, 2rem)' }}>Contact Support</h1>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Describe what you need help with. We will respond as soon as possible.
      </p>
      <p style={{ marginBottom: 20, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
        <strong>Accessibility:</strong> If you encounter barriers while using Crown Hub,{' '}
        <a href="mailto:accessibility@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>report an accessibility issue</a>.
      </p>

      <form onSubmit={handleSubmit} style={{ ...cardGlass, padding: 24, borderRadius: 16, marginBottom: 24 }}>
        <div style={{ marginBottom: 20 }}>
          <label htmlFor="support-name" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Your name</label>
          <input
            id="support-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder={userName || 'Your name'}
            style={{ width: '100%', padding: '12px 16px', fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.1)', color: '#fff', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label htmlFor="support-email" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Email</label>
          <input
            id="support-email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder={userEmail || 'your@email.com'}
            required
            style={{ width: '100%', padding: '12px 16px', fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.1)', color: '#fff', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label htmlFor="support-message" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>How can we help?</label>
          <textarea
            id="support-message"
            value={form.message}
            onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
            placeholder="Describe your question or issue..."
            required
            rows={5}
            style={{ width: '100%', padding: '12px 16px', fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.1)', color: '#fff', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="ch-btn"
          style={{ padding: '12px 24px', fontSize: 16 }}
        >
          {sending ? 'Sending…' : 'Send message'}
        </button>
        {result && (
          <p role="alert" id="support-result" style={{ marginTop: 16, color: result.success ? '#a8e6a8' : '#f08a8a', fontSize: 14 }}>{result.msg}</p>
        )}
      </form>

      <Link
        to="/director"
        style={{
          display: 'inline-block',
          padding: '10px 20px',
          background: 'rgba(100, 80, 120, 0.6)',
          color: goldLight,
          border: `1px solid ${gold}`,
          borderRadius: 10,
          textDecoration: 'none',
          fontWeight: 500,
          marginTop: 8,
        }}
      >
        ← Back to dashboard
      </Link>
    </div>
  )
}
