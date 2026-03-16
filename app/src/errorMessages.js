/**
 * Maps Firebase/Stripe error codes to user-friendly messages.
 */
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback
  const msg = err?.message || ''
  const code = err?.code || err?.details?.code || ''

  const map = {
    'failed-precondition': 'This action cannot be completed right now. Please check your setup and try again.',
    'unauthenticated': 'Please sign in and try again.',
    'permission-denied': 'You don\'t have permission to do this.',
    'not-found': 'The requested item was not found.',
    'invalid-argument': msg || 'Invalid input. Please check and try again.',
    'resource-exhausted': 'Limit reached. Please try again later.',
    'internal': msg || fallback,
  }

  if (map[code]) return map[code]
  if (msg && msg.length < 150) return msg
  if (/stripe|payment|checkout/i.test(msg)) return msg
  return fallback
}
