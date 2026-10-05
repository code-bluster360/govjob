// Text inputs, textarea, select and checkbox styled per theme.md §5.4.
import { InfoTip } from './Tooltip.jsx'

export function controlClasses(invalid, className = '') {
  return [
    'block w-full rounded-xl border bg-surface px-3 text-fg placeholder:text-fg-muted',
    'transition-colors focus:outline-hidden focus:ring-3',
    'disabled:cursor-not-allowed disabled:opacity-60',
    invalid
      ? 'border-danger focus:border-danger focus:ring-danger/30'
      : 'border-line-strong focus:border-secondary-400 focus:ring-secondary-400/30',
    className,
  ].join(' ')
}

const invalidOf = (props) => props['aria-invalid'] === true || props['aria-invalid'] === 'true'

export function Input({ className = '', ...props }) {
  return <input className={controlClasses(invalidOf(props), `min-h-11 ${className}`)} {...props} />
}

export function Textarea({ className = '', rows = 4, ...props }) {
  return <textarea rows={rows} className={controlClasses(invalidOf(props), `py-2.5 ${className}`)} {...props} />
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={controlClasses(invalidOf(props), `min-h-11 pr-8 ${className}`)} {...props}>
      {children}
    </select>
  )
}

/** Checkbox with its label (and optional hint) as one 44px+ touch target; tip adds an (i) tooltip. */
export function Checkbox({ id, label, hint, tip, className = '', ...props }) {
  const box = (
    <label htmlFor={id} className={`flex min-h-11 cursor-pointer items-start gap-3 py-2 ${tip ? '' : className}`}>
      <input id={id} type="checkbox" className="mt-1 size-5 shrink-0 cursor-pointer accent-primary-500" {...props} />
      <span>
        <span className="text-fg">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-fg-muted">{hint}</span>}
      </span>
    </label>
  )

  if (!tip) return box

  // The (i) button sits outside the label so clicking it does not toggle the box.
  return (
    <div className={`flex items-start gap-1 ${className}`}>
      {box}
      <InfoTip text={tip} className="mt-2.5" />
    </div>
  )
}
