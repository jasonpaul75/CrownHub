import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cardGlass, gold } from '../theme'
import { getAgeYears, getEligibilityStatus } from '../lib/ageEligibility'
import { VENDOR_BUSINESS_TYPES } from '../lib/vendorBusinessTypes'

// Only this email can sign up as Admin
const ADMIN_EMAIL = 'jason.paul75@gmail.com'

const loginBoxStyle = {
  maxWidth: 420,
  width: 'min(100%, 420px)',
  padding: 'clamp(16px, 4vw, 24px)',
  margin: '0 16px',
  ...cardGlass,
  borderRadius: 20,
}

const signUpBoxStyle = { ...loginBoxStyle, maxWidth: 440, width: 'min(100%, 440px)' }

const pageBgStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundImage: 'url(/login-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
}

const logoBlock = (
  <div style={{ textAlign: 'center', marginBottom: 24 }}>
    <span
      style={{
        fontSize: 28,
        fontWeight: 700,
        letterSpacing: '0.05em',
        fontFamily: "'Cormorant Garamond', serif",
        color: gold,
      }}
    >
      Crown Hub
    </span>
  </div>
)

export default function Login() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [role, setRole] = useState('user')
  const [businessLegalName, setBusinessLegalName] = useState('')
  const [businessAddress, setBusinessAddress] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === '1')
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [parentalConsent, setParentalConsent] = useState(false)

  const age = useMemo(() => getAgeYears((dateOfBirth || '').trim()), [dateOfBirth])
  const eligibilityStatus = useMemo(() => getEligibilityStatus(age), [age])
  const showParentalConsent = eligibilityStatus === 'needs_consent'
  const isUnderAge = eligibilityStatus === 'under_min'

  useEffect(() => {
    if (searchParams.get('signup') === '1') setIsSignUp(true)
    const roleParam = searchParams.get('role')
    if (roleParam === 'director' || roleParam === 'user' || roleParam === 'vendor') {
      setRole(roleParam)
      setIsSignUp(true)
    }
  }, [searchParams])

  useEffect(() => {
    const emailLower = (email || '').trim().toLowerCase()
    if (role === 'admin' && emailLower !== ADMIN_EMAIL) setRole('user')
  }, [email, role])

  async function handleForgotPassword(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase())
      setMessage('Check your email for a link to reset your password.')
    } catch (err) {
      setMessage(err.message || 'Could not send reset email.')
    }
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)
    try {
      if (isSignUp) {
        const usernameTrim = (username || '').trim()
        const firstNameTrim = (firstName || '').trim()
        const lastNameTrim = (lastName || '').trim()
        const addressTrim = (address || '').trim()
        const phoneTrim = (phoneNumber || '').trim()
        const dobTrim = (dateOfBirth || '').trim()
        const businessLegalTrim = (businessLegalName || '').trim()
        const businessAddrTrim = (businessAddress || '').trim()
        const businessTypeTrim = (businessType || '').trim()
        if (!usernameTrim || !firstNameTrim || !lastNameTrim) {
          setMessage('Username, first name, and last name are required.')
          setLoading(false)
          return
        }
        if (!dobTrim) {
          setMessage('Date of birth is required for all accounts.')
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
        if (role === 'director' && (!addressTrim || !phoneTrim)) {
          setMessage('Address and phone number are required for directors.')
          setLoading(false)
          return
        }
        if (role === 'vendor' && (!businessLegalTrim || !businessAddrTrim || !businessTypeTrim)) {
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
        const existing = await getDoc(doc(db, 'usernames', usernameKey))
        if (existing.exists()) {
          setMessage('That username is already taken.')
          setLoading(false)
          return
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        const emailLower = (email || '').trim().toLowerCase()
        const allowedRole = (role === 'admin' && emailLower !== ADMIN_EMAIL) ? 'user' : role
        const userData = {
          email: cred.user.email,
          username: usernameTrim,
          firstName: firstNameTrim,
          lastName: lastNameTrim,
          role: allowedRole,
          profileComplete: true,
          createdAt: new Date().toISOString(),
        }
        if (allowedRole === 'director') {
          userData.directorAccess = null
        }
        if (allowedRole === 'vendor') {
          userData.businessLegalName = businessLegalTrim
          userData.businessAddress = businessAddrTrim
          userData.businessType = businessTypeTrim
        }
        await setDoc(doc(db, 'users', cred.user.uid), userData)
        const privData = {
          firstName: firstNameTrim,
          lastName: lastNameTrim,
          address: role === 'director' ? (addressTrim || null) : null,
          phoneNumber: role === 'director' ? (phoneTrim || null) : null,
          dateOfBirth: dobTrim || null,
        }
        if (status === 'needs_consent' && parentalConsent) {
          privData.parentalConsentAt = new Date().toISOString()
        }
        await setDoc(doc(db, 'users', cred.user.uid, 'private', 'profile'), privData)
        await setDoc(doc(db, 'usernames', usernameKey), { userId: cred.user.uid })
        setMessage('Account created. You are signed in.')
      } else {
        await signInWithEmailAndPassword(auth, email, password)
        setMessage('Signed in.')
      }
      window.location.href = '/'
    } catch (err) {
      setMessage(err.message || 'Something went wrong.')
    }
    setLoading(false)
  }

  if (showForgotPassword) {
    return (
      <div style={pageBgStyle}>
        <div style={loginBoxStyle}>
          {logoBlock}
          <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', marginBottom: 24 }}>Reset your password</p>

          <form onSubmit={handleForgotPassword}>
            <div style={{ marginBottom: 16 }}>
              <label htmlFor="forgot-email" style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Email</label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your account email"
                className="ch-input"
              />
            </div>
            <button type="submit" disabled={loading} className="ch-btn" style={{ width: '100%' }}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => { setShowForgotPassword(false); setMessage(''); }}
            style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline' }}
          >
            Back to sign in
          </button>

          {message && (
            <p role="alert" id="forgot-message" style={{ marginTop: 16, padding: 12, background: message.includes('Could not') ? 'rgba(240,100,100,0.3)' : 'rgba(100,200,100,0.3)', color: '#fff', borderRadius: 12, fontSize: 14 }}>{message}</p>
          )}
        </div>
      </div>
    )
  }

  const labelStyle = { display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }
  const boxStyle = isSignUp ? signUpBoxStyle : loginBoxStyle

  return (
    <div style={pageBgStyle}>
      <div style={boxStyle}>
        {logoBlock}

        <form onSubmit={handleSubmit}>
          {isSignUp && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="signup-username" style={labelStyle}>Username</label>
                <input id="signup-username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="Unique display name" minLength={2} className="ch-input" aria-invalid={!!message && (message.includes('Username') || message.includes('username'))} aria-describedby={message ? 'login-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="signup-firstname" style={labelStyle}>First name</label>
                <input id="signup-firstname" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="First name" className="ch-input" aria-invalid={!!message && message.includes('first name')} aria-describedby={message ? 'login-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="signup-lastname" style={labelStyle}>Last name</label>
                <input id="signup-lastname" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required placeholder="Last name" className="ch-input" aria-invalid={!!message && message.includes('last name')} aria-describedby={message ? 'login-message' : undefined} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="signup-dob" style={labelStyle}>Date of birth</label>
                <input id="signup-dob" type="date" value={dateOfBirth} onChange={(e) => { setDateOfBirth(e.target.value); setParentalConsent(false); }} required className="ch-input" aria-invalid={!!message && (message.includes('13') || message.includes('Date of birth') || message.includes('date of birth'))} aria-describedby={message ? 'login-message' : undefined} />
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
              {role === 'director' && (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <label htmlFor="signup-address" style={labelStyle}>Address</label>
                    <input id="signup-address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} required={role === 'director'} placeholder="Street address, city, state, zip" className="ch-input" aria-invalid={!!message && message.includes('Address')} aria-describedby={message ? 'login-message' : undefined} />
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label htmlFor="signup-phone" style={labelStyle}>Phone number</label>
                    <input id="signup-phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required={role === 'director'} placeholder="Phone number" className="ch-input" aria-invalid={!!message && message.includes('phone')} aria-describedby={message ? 'login-message' : undefined} />
                  </div>
                </>
              )}
              {role === 'vendor' && (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <label htmlFor="signup-business-name" style={labelStyle}>Legal business name</label>
                    <input id="signup-business-name" type="text" value={businessLegalName} onChange={(e) => setBusinessLegalName(e.target.value)} required={role === 'vendor'} placeholder="Official business name as registered" className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'login-message' : undefined} />
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label htmlFor="signup-business-address" style={labelStyle}>Business address</label>
                    <input id="signup-business-address" type="text" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} required={role === 'vendor'} placeholder="Street address, city, state, zip" className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'login-message' : undefined} />
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label htmlFor="signup-business-type" style={labelStyle}>Business type</label>
                    <select id="signup-business-type" value={businessType} onChange={(e) => setBusinessType(e.target.value)} required={role === 'vendor'} className="ch-input" aria-invalid={!!message && message.includes('business')} aria-describedby={message ? 'login-message' : undefined}>
                      <option value="">Select type</option>
                      {VENDOR_BUSINESS_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </>
          )}
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="login-email" style={labelStyle}>Email</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="ch-input" aria-invalid={!!message && (message.includes('email') || message.includes('Email') || message.includes('auth/'))} aria-describedby={message ? 'login-message' : undefined} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="login-password" style={labelStyle}>Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="ch-input" aria-invalid={!!message && message.includes('password')} aria-describedby={message ? 'login-message' : undefined} />
          </div>
          {isSignUp && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  style={{ marginTop: 4, flexShrink: 0 }}
                />
                <span>
                  I have read and agree to the{' '}
                  <Link to="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ch-gold)', textDecoration: 'underline' }}>Terms of Service</Link>.
                </span>
              </label>
            </div>
          )}
          {isSignUp && (
            <div style={{ marginBottom: 16 }}>
              <label htmlFor="signup-role" style={labelStyle}>Role</label>
              <select
                id="signup-role"
                value={(role === 'admin' && (email || '').trim().toLowerCase() !== ADMIN_EMAIL) ? 'user' : role}
                onChange={(e) => setRole(e.target.value)}
                className="ch-input"
              >
                <option value="user">User</option>
                <option value="vendor">Vendor</option>
                <option value="director">Director</option>
                <option value="judge">Judge</option>
                {(email || '').trim().toLowerCase() === ADMIN_EMAIL && <option value="admin">Admin</option>}
              </select>
            </div>
          )}
          <button type="submit" disabled={loading || (isSignUp && !agreedToTerms) || (isSignUp && isUnderAge) || (isSignUp && showParentalConsent && !parentalConsent)} className="ch-btn" style={{ width: '100%' }}>
            {loading ? 'Please wait…' : isSignUp ? 'Sign up' : 'Sign in'}
          </button>
        </form>

        {!isSignUp && (
          <button
            type="button"
            onClick={() => { setShowForgotPassword(true); setMessage(''); }}
            style={{ width: '100%', marginTop: 8, padding: 8, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline', fontSize: 14 }}
          >
            Forgot password?
          </button>
        )}

        <button
          type="button"
          onClick={() => { setIsSignUp(!isSignUp); setMessage(''); setUsername(''); setFirstName(''); setLastName(''); setAddress(''); setPhoneNumber(''); setDateOfBirth(''); setBusinessLegalName(''); setBusinessAddress(''); setBusinessType(''); setAgreedToTerms(false); setParentalConsent(false); }}
          style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', textDecoration: 'underline' }}
        >
          {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
        </button>

        {isSignUp && (
          <p style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
            By signing up, you agree to our{' '}
            <Link to="/terms" style={{ color: 'var(--ch-gold)', textDecoration: 'underline' }}>Terms of Service</Link> and{' '}
            <Link to="/privacy" style={{ color: 'var(--ch-gold)', textDecoration: 'underline' }}>Privacy Policy</Link>.
          </p>
        )}
        {!isSignUp && (
          <p style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
            <Link to="/privacy" style={{ color: 'var(--ch-gold)', textDecoration: 'underline' }}>Privacy Policy</Link>
          </p>
        )}

        {message && (
          <p role="alert" id="login-message" style={{ marginTop: 16, padding: 12, background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.95)', borderRadius: 12, fontSize: 14 }}>{message}</p>
        )}
      </div>
    </div>
  )
}
