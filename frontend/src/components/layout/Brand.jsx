import { Link } from 'react-router'
import { t } from '../../lang/bn.js'

/** "Gov" + gold "Job", as on the course banners (theme.md §1). */
export function Wordmark({ className = 'text-2xl' }) {
  return (
    <span lang="en" className={`font-display font-bold ${className}`}>
      Gov<span className="text-accent-500">Job</span>
    </span>
  )
}

/** Logo mark + wordmark, linking home. */
export function BrandLink({ to = '/', size = 'size-9', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-xl ${className}`} aria-label={t('brand.name')}>
      <img src="/brand/logo-256.png" alt="" width="36" height="36" className={size} />
      <Wordmark />
    </Link>
  )
}

/** Brand mark pulsing while the session is checked. */
export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <img src="/brand/logo-256.png" alt="" width="64" height="64" className="size-16 animate-pulse motion-reduce:animate-none" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
