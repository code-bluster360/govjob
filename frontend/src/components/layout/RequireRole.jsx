import { ShieldAlert } from 'lucide-react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { ButtonLink } from '../ui/Button.jsx'
import { FullPageLoader } from './Brand.jsx'

/**
 * Client-side gate for role-only areas. Cosmetic: the API enforces roles itself.
 * Guests go to /login?next=..., other roles see a 403 message.
 */
export default function RequireRole({ roles, children }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <FullPageLoader />

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  if (!roles.includes(user.role)) {
    return (
      <main className="grid min-h-dvh place-items-center px-4">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <ShieldAlert className="size-12 text-warning" aria-hidden="true" />
          <h1 className="text-2xl font-bold">{t('errors.forbidden')}</h1>
          <ButtonLink to="/" variant="secondary">
            {t('errors.goHome')}
          </ButtonLink>
        </div>
      </main>
    )
  }

  return children
}
