import { CircleAlert, Inbox } from 'lucide-react'
import { t } from '../../lang/bn.js'
import Button from './Button.jsx'

// Loading, empty and error states (theme.md §5.11): skeletons, not spinners, for page loads.

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none ${className}`} aria-hidden="true" />
}

/** A stack of skeleton rows with a screen-reader loading label. */
export function SkeletonList({ rows = 4, rowClassName = 'h-16' }) {
  return (
    <div className="space-y-3" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={rowClassName} />
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, children }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <Icon className="size-10 text-fg-muted" aria-hidden="true" />
      <p className="text-fg-2">{title}</p>
      {children}
    </div>
  )
}

export function ErrorState({ message = t('errors.loadFailed'), onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-danger/40 bg-danger/10 px-6 py-10 text-center">
      <CircleAlert className="size-10 text-danger" aria-hidden="true" />
      <p className="text-fg">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}
