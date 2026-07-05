/**
 * Director audit trail — logs director actions to Firestore for transparency and accountability.
 */
import { collection, addDoc, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { db, auth } from '../firebase'

/**
 * Log a director action. Call after successful Firestore writes.
 * @param {string} eventId - Event ID
 * @param {string} action - Action type (e.g. 'deduction_save', 'contestant_update', 'recompute_results')
 * @param {object} details - Additional context (contestantId, areaId, deduction, etc.)
 */
export async function logDirectorAction(eventId, action, details = {}) {
  if (!eventId || !action) return
  const user = auth.currentUser
  if (!user) return
  try {
    await addDoc(collection(db, 'events', eventId, 'auditLog'), {
      createdAt: new Date(),
      userId: user.uid,
      userEmail: user.email || null,
      action,
      details: { ...details },
    })
  } catch (e) {
    console.error('Audit log failed:', e)
  }
}

/**
 * Fetch recent audit log entries for an event.
 * @param {string} eventId - Event ID
 * @param {number} maxEntries - Max entries to fetch (default 100)
 * @returns {Promise<Array>}
 */
export async function getAuditLog(eventId, maxEntries = 100) {
  if (!eventId) return []
  try {
    const q = query(
      collection(db, 'events', eventId, 'auditLog'),
      orderBy('createdAt', 'desc'),
      limit(maxEntries)
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.() || d.data().createdAt }))
  } catch (e) {
    console.error('Failed to fetch audit log:', e)
    return []
  }
}
