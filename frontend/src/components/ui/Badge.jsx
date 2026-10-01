// Status badges (theme.md §5.10). Always carry text, never color alone.
const TONES = {
  success: 'bg-primary-900 text-primary-400',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  muted: 'bg-surface-3 text-fg-muted',
  info: 'bg-secondary-900 text-secondary-400',
  accent: 'bg-accent-500 text-ink',
}

export default function Badge({ tone = 'muted', className = '', children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium ${TONES[tone]} ${className}`}>
      {children}
    </span>
  )
}
