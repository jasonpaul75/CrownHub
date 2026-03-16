/** Cookie & tracking consent for Crown Hub - GDPR/ePrivacy compliant */

const STORAGE_KEY = 'crownhub_cookie_consent'

const defaultConsent = {
  analytics: false,
  functional: false,
  marketing: false,
  decidedAt: null, // ISO string when user made a choice
}

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

/** Returns true if user has made a consent choice (accepted or rejected non-essential) */
export function hasConsentDecision() {
  const s = getStored()
  return s != null && (s.decidedAt != null || s.decision != null)
}

/** User accepted all non-essential (Accept All) */
export function hasAcceptedAll() {
  const s = getStored()
  if (!s) return false
  return s.analytics === true && s.functional === true && s.marketing === true
}

/** User explicitly rejected non-essential */
export function hasRejectedNonEssential() {
  const s = getStored()
  if (!s) return false
  return s.rejected === true || (s.analytics === false && s.functional === false && s.marketing === false && s.decidedAt != null)
}

/** Are analytics permitted? (only true if user accepted) */
export function isAnalyticsEnabled() {
  const s = getStored()
  if (!s) return false
  return s.analytics === true
}

/** Are functional (preference) cookies permitted? */
export function isFunctionalEnabled() {
  const s = getStored()
  if (!s) return false
  return s.functional === true
}

/** Is marketing tracking permitted? */
export function isMarketingEnabled() {
  const s = getStored()
  if (!s) return false
  return s.marketing === true
}

/** Save consent - accept all non-essential */
export function acceptAll() {
  const payload = {
    analytics: true,
    functional: true,
    marketing: true,
    rejected: false,
    decidedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/** Save consent - reject non-essential */
export function rejectNonEssential() {
  const payload = {
    analytics: false,
    functional: false,
    marketing: false,
    rejected: true,
    decidedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/** Update individual preferences (for Privacy Settings page) */
export function updateConsent({ analytics, functional, marketing }) {
  const current = getStored() || { ...defaultConsent }
  const payload = {
    analytics: analytics !== undefined ? analytics : current.analytics,
    functional: functional !== undefined ? functional : current.functional,
    marketing: marketing !== undefined ? marketing : current.marketing,
    rejected: false,
    decidedAt: current.decidedAt || new Date().toISOString(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/** Get current consent state for display */
export function getConsentState() {
  const s = getStored()
  if (!s) return { ...defaultConsent, decidedAt: null }
  return {
    analytics: s.analytics === true,
    functional: s.functional === true,
    marketing: s.marketing === true,
    decidedAt: s.decidedAt || null,
  }
}
