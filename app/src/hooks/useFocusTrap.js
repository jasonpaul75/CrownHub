import { useEffect, useRef } from 'react'

/**
 * Traps focus inside a container (e.g. modal). Restores focus to the previous
 * active element when the trap is released. Call with containerRef when open.
 * @param {boolean} open - Whether the trap is active
 * @param {function} [onEscape] - Called when Escape is pressed (e.g. to close modal)
 */
export function useFocusTrap(open, onEscape) {
  const containerRef = useRef(null)
  const previousActiveRef = useRef(null)
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    if (!open || !containerRef.current) return
    previousActiveRef.current = document.activeElement
    const container = containerRef.current
    const focusable = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (first) first.focus()

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onEscapeRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          if (last) last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          if (first) first.focus()
        }
      }
    }
    container.addEventListener('keydown', handleKeyDown)
    return () => {
      container.removeEventListener('keydown', handleKeyDown)
      if (previousActiveRef.current && typeof previousActiveRef.current.focus === 'function') {
        previousActiveRef.current.focus()
      }
    }
  }, [open])

  return containerRef
}
