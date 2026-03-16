/**
 * Age eligibility helpers for Terms of Service §1.
 * - Under 13: blocked
 * - 13–15: requires parental consent
 * - 16+: no consent required
 */

/**
 * Compute age in years from a date string (YYYY-MM-DD).
 * @param {string} dateStr - ISO date string (YYYY-MM-DD)
 * @returns {number|null} - Age in years, or null if invalid
 */
export function getAgeYears(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const d = new Date(dateStr.trim())
  if (isNaN(d.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - d.getFullYear()
  const monthDiff = today.getMonth() - d.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d.getDate())) age--
  return age
}

/** Minimum age to use the service (COPPA-style). */
export const MIN_AGE = 13

/** Age below which parental consent is required. */
export const PARENTAL_CONSENT_MAX_AGE = 15

/**
 * @param {number|null} age
 * @returns {'under_min'|'needs_consent'|'eligible'}
 */
export function getEligibilityStatus(age) {
  if (age === null) return 'under_min' // treat invalid/missing as blocked
  if (age < MIN_AGE) return 'under_min'
  if (age <= PARENTAL_CONSENT_MAX_AGE) return 'needs_consent'
  return 'eligible'
}
