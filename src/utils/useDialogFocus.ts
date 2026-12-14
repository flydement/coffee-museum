import { useEffect, useRef, type RefObject } from 'react'
import { acquireModalScrollLock } from './platform'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export interface UseDialogFocusOptions {
  /** When false the hook is inert (dialog not mounted). */
  open: boolean
  /** Called on Escape. Omit to keep Escape handling in the caller. */
  onEscape?: () => void
  /** Focus this element on mount instead of the first focusable child. */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Keep background page scrolling locked while open. Defaults to true. */
  lockScroll?: boolean
}

/**
 * Shared modal plumbing: reference-counted scroll lock, focus trap, Escape handling and
 * focus restoration.
 *
 * Before v7.0 only QuickFinder had a focus trap; the specimen / compare / postcard modals could
 * tab out into the page behind them and dropped focus on close.
 */
export function useDialogFocus({
  open,
  onEscape,
  initialFocusRef,
  lockScroll = true,
}: UseDialogFocusOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const releaseScrollLock = lockScroll ? acquireModalScrollLock() : null

    const focusTimer = window.setTimeout(() => {
      const preferred = initialFocusRef?.current
      if (preferred) {
        preferred.focus()
        return
      }
      const first = containerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
      first?.focus()
    }, 20)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscapeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !containerRef.current) return
      const focusables = Array.from(
        containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement)
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      releaseScrollLock?.()
      previousFocusRef.current?.focus?.()
      previousFocusRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lockScroll])

  return containerRef
}
