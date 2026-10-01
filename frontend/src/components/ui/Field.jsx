import { CircleAlert } from 'lucide-react'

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
 */
export default function Field({ id, label, required = false, hint, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg-2">
          {label}
          {required && (
            <span className="text-danger" aria-hidden="true">
              {' '}*
            </span>
          )}
        </label>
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
