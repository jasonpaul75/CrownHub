import { useEffect } from 'react'

/** No-op blocker used when useBlocker is unavailable (data router not in use). */
export const noopBlocker = {
  state: 'unblocked',
  proceed: () => {},
  reset: () => {},
}

/**
 * Blocks navigation when isDirty is true.
 * - beforeunload: warns on tab close / refresh
 * - Blocker: returns no-op (useBlocker requires data router; skipped to avoid crash)
 * @param {boolean} isDirty
 * @returns {{ blocker: { state: string, proceed: () => void, reset: () => void } }}
 */
export function useUnsavedChanges(isDirty) {
  useEffect(() => {
    const handler = (e) => {
      if (isDirty) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  return { blocker: noopBlocker }
}
