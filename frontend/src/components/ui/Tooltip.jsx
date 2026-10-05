import { Info } from 'lucide-react'
import { cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../../lang/bn.js'

const GAP = 8
const MARGIN = 12

/**
 * Hover/focus tooltip for one child element. Rendered in a portal with fixed
 * positioning, so scrolling containers (tables, the sidebar) never clip it.
 * side: 'top' (default, flips below when there is no room) or 'right'.
 * className sizes the wrapper, e.g. when the child is a full-width filter.
 */
export default function Tooltip({ content, side = 'top', className = '', children }) {
  const id = useId()
  const anchorRef = useRef(null)
  const tipRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)

  const show = useCallback(() => setOpen(true), [])
  const hide = useCallback(() => {
    setOpen(false)
    setPosition(null)
  }, [])

  useLayoutEffect(() => {
    if (!open || !anchorRef.current || !tipRef.current) return
    const anchor = anchorRef.current.getBoundingClientRect()
    const tip = tipRef.current.getBoundingClientRect()
    const clampX = (x) => Math.min(Math.max(x, MARGIN), window.innerWidth - tip.width - MARGIN)
    const clampY = (y) => Math.min(Math.max(y, MARGIN), window.innerHeight - tip.height - MARGIN)

    if (side === 'right' && anchor.right + GAP + tip.width + MARGIN <= window.innerWidth) {
      setPosition({ left: anchor.right + GAP, top: clampY(anchor.top + anchor.height / 2 - tip.height / 2) })
      return
    }

    const above = anchor.top - GAP - tip.height
    setPosition({
      left: clampX(anchor.left + anchor.width / 2 - tip.width / 2),
      top: above >= MARGIN ? above : anchor.bottom + GAP,
    })
  }, [open, side, content])

  useEffect(() => {
    if (!open) return
    const onKey = (event) => event.key === 'Escape' && hide()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', hide, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', hide, true)
    }
  }, [open, hide])

  if (!content) return children

  return (
    <>
      <span
        ref={anchorRef}
        className={`inline-flex max-w-full ${className}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') })}
      </span>
      {open &&
        createPortal(
          <div
            ref={tipRef}
            id={id}
            role="tooltip"
            style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}
            className="pointer-events-none fixed z-[100] max-w-72 rounded-lg border border-line-strong bg-surface-3 px-3 py-2 text-left text-sm leading-relaxed font-normal text-fg shadow-card"
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  )
}

/** A small (i) button that explains the control next to it. */
export function InfoTip({ text, className = '' }) {
  if (!text) return null

  return (
    <Tooltip content={text}>
      <button
        type="button"
        aria-label={t('common.moreInfo')}
        className={`grid size-6 shrink-0 cursor-help place-items-center rounded-full text-fg-muted transition-colors hover:text-secondary-400 focus-visible:text-secondary-400 ${className}`}
      >
        <Info className="size-4" aria-hidden="true" />
      </button>
    </Tooltip>
  )
}
