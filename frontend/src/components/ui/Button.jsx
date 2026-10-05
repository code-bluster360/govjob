import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router'
import Tooltip from './Tooltip.jsx'

// Variants and sizes from theme.md §5.3. Touch targets are at least 44px.
const VARIANTS = {
  primary: 'bg-primary-500 text-ink hover:bg-primary-400 active:bg-primary-600',
  gradient: 'bg-brand-gradient text-white hover:brightness-110',
  secondary: 'border border-line-strong bg-surface-2 text-fg hover:bg-surface-3',
  ghost: 'text-fg-2 hover:bg-white/5 hover:text-fg',
  facebook: 'bg-secondary-600 text-white hover:bg-secondary-700',
  danger: 'bg-danger-600 text-white hover:brightness-110',
}

const SIZES = {
  sm: 'min-h-11 px-3 text-sm',
  md: 'min-h-11 px-4',
  lg: 'min-h-13 px-6 text-lg',
}

export function buttonClasses({ variant = 'primary', size = 'md', iconOnly = false, className = '' } = {}) {
  return [
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap',
    'transition-[background-color,color,filter] duration-150',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    iconOnly ? 'aspect-square !px-0' : '',
    className,
  ].join(' ')
}

/** tooltip: optional hover/focus explanation (see Tooltip.jsx). */
export default function Button({
  variant,
  size,
  iconOnly,
  icon: Icon,
  loading = false,
  disabled,
  type = 'button',
  className,
  tooltip,
  children,
  ...props
}) {
  const button = (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, iconOnly, className })}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon className="size-5" aria-hidden="true" />
      )}
      {children}
    </button>
  )

  return tooltip ? <Tooltip content={tooltip}>{button}</Tooltip> : button
}

/** A router link that looks like a button. */
export function ButtonLink({ variant, size, iconOnly, icon: Icon, className, tooltip, children, ...props }) {
  const link = (
    <Link className={buttonClasses({ variant, size, iconOnly, className })} {...props}>
      {Icon && <Icon className="size-5" aria-hidden="true" />}
      {children}
    </Link>
  )

  return tooltip ? <Tooltip content={tooltip}>{link}</Tooltip> : link
}
