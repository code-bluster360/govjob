import { CircleAlert } from 'lucide-react'
import { InfoTip } from './Tooltip.jsx'

/** aria props linking an input to its hint/error text. */
export function describedBy(id, { error, hint } = {}) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  }
}

/**
 * Label above, control, then hint or error below (theme.md §5.4).
 * Pass the same id to the control and spread describedBy(id, { error, hint }) on it.
 * tip: optional longer explanation, shown in a tooltip from an (i) button after the label.
 */
export default function Field({ id, label, required = false, hint, tip, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-center gap-1">
          <label htmlFor={id} className="block text-sm font-medium text-fg-2">
            {label}
            {required && (
              <span className="text-danger" aria-hidden="true">
                {' '}*
              </span>
            )}
          </label>
          <InfoTip text={tip} />
        </div>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm text-danger">
          <CircleAlert className="mt-1 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-fg-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
