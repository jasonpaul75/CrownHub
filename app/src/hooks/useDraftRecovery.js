import { useState, useEffect, useCallback } from 'react'

const STORAGE_PREFIX = 'crownhub-draft-'
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

/**
 * Persists form drafts to localStorage and offers "Resume draft?" on return.
 * @param {string} key - Unique key for this form (e.g. 'profile-edit', 'event-create')
 * @param {object} formState - Current form values (will be serialized)
 * @param {boolean} hasContent - True when form has any user-entered content
 * @param {function} onApplyDraft - Called with parsed draft when user resumes
 * @param {function} onClearDraft - Call after successful save
 * @returns {{ showResumePrompt: boolean, resumeDraft: () => void, discardDraft: () => void }}
 */
export function useDraftRecovery(key, formState, hasContent, onApplyDraft, onClearDraft) {
  const storageKey = STORAGE_PREFIX + key
  const [showResumePrompt, setShowResumePrompt] = useState(false)
  const [storedDraft, setStoredDraft] = useState(null)

  // Load and check for existing draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return
      const parsed = JSON.parse(raw)
      const age = parsed?._ts ? Date.now() - parsed._ts : Infinity
      if (age > DRAFT_TTL_MS) {
        localStorage.removeItem(storageKey)
        return
      }
      const { _ts, ...draft } = parsed
      if (Object.keys(draft).length > 0) {
        setStoredDraft(draft)
        setShowResumePrompt(true)
      }
    } catch {
      localStorage.removeItem(storageKey)
    }
  }, [storageKey])

  // Persist draft when form has content (debounced)
  useEffect(() => {
    if (!hasContent) return
    const payload = { ...formState, _ts: Date.now() }
    const id = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(payload))
      } catch {
        // Ignore quota errors
      }
    }, 500)
    return () => clearTimeout(id)
  }, [storageKey, hasContent, formState])

  const resumeDraft = useCallback(() => {
    if (storedDraft) {
      onApplyDraft(storedDraft)
    }
    setShowResumePrompt(false)
    setStoredDraft(null)
  }, [storedDraft, onApplyDraft])

  const discardDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey)
    } catch {}
    setShowResumePrompt(false)
    setStoredDraft(null)
    onClearDraft?.()
  }, [storageKey, onClearDraft])

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey)
    } catch {}
    setStoredDraft(null)
    setShowResumePrompt(false)
  }, [storageKey])

  return { showResumePrompt, storedDraft, resumeDraft, discardDraft, clearDraft }
}
