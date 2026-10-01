import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { t } from '../../lang/bn.js'
import Button from './Button.jsx'

/**
 * Native <dialog>: focus trap and Esc come from the browser. Children mount only
 * while open, so forms inside start fresh each time.
 */
export default function Modal({ open, onClose, title, footer, size = 'md', children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const sizeClass = size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg'

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === ref.current) onClose?.()
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose?.()
      }}
      className={`m-auto w-[calc(100%-2rem)] ${sizeClass} rounded-[20px] border border-line bg-surface p-0 text-fg shadow-card backdrop:bg-black/70 backdrop:backdrop-blur-sm`}
    >
      {open && (
        <>
          <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
            <h2 id={titleId} className="text-xl font-bold">
              {title}
            </h2>
            <Button variant="ghost" iconOnly icon={X} aria-label={t('common.close')} onClick={onClose} />
          </header>
          <div className="max-h-[70dvh] overflow-y-auto px-5 py-5">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-line px-5 py-4">{footer}</footer>}
        </>
      )}
    </dialog>
  )
}
