import {
  BadgeDollarSign,
  BookOpen,
  ExternalLink,
  FileCheck2,
  FolderTree,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext.jsx'
import { useMediaQuery } from '../../hooks/useMediaQuery.js'
import { t } from '../../lang/bn.js'
import { errorMessage } from '../../lib/errors.js'
import Button from '../ui/Button.jsx'
import ErrorBoundary from '../ui/ErrorBoundary.jsx'
import Tooltip from '../ui/Tooltip.jsx'
import { BrandLink } from './Brand.jsx'

// Items a role can't use are hidden, not disabled (theme.md §5.9).
const NAV = [
  { to: '/admin/activity-logs', label: 'admin.nav.activityLogs', icon: Shield, roles: ['admin'] },
  { to: '/admin/course-materials', label: 'materials.nav', icon: BookOpen, roles: ['admin', 'staff'], materials: true },
  { to: '/admin', end: true, label: 'admin.nav.dashboard', icon: LayoutDashboard, roles: ['admin', 'staff'] },
  { to: '/admin/form-responses', label: 'admin.nav.formResponses', icon: FileCheck2, roles: ['admin', 'staff'] },
  { to: '/admin/enrollments', label: 'admin.nav.enrollments', icon: Users, roles: ['admin', 'staff'] },
  { to: '/admin/students', label: 'admin.nav.students', icon: UserCheck, roles: ['admin', 'staff'] },
  { to: '/admin/reports', label: 'admin.nav.reports', icon: BadgeDollarSign, roles: ['admin'] },
  { to: '/admin/staff', label: 'admin.nav.staff', icon: Shield, roles: ['admin'] },
  { to: '/admin/courses', label: 'admin.nav.courses', icon: BookOpen, roles: ['admin'] },
  { to: '/admin/categories', label: 'admin.nav.categories', icon: FolderTree, roles: ['admin'] },
  { to: '/admin/teachers', label: 'admin.nav.teachers', icon: GraduationCap, roles: ['admin'] },
  { to: '/admin/free-videos', label: 'admin.nav.freeVideos', icon: Video, roles: ['admin', 'staff'] },
  { to: '/admin/settings', label: 'admin.nav.settings', icon: Settings, roles: ['admin'] },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => setDrawerOpen(false), [location.pathname])

  // The admin panel is in English (see lang/locale.js); restore Bangla when leaving it.
  useEffect(() => {
    document.documentElement.lang = 'en'
    return () => {
      document.documentElement.lang = 'bn'
    }
  }, [])

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      toast.success(t('auth.loggedOut'))
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(errorMessage(error))
      setLoggingOut(false)
    }
  }

  const sidebarHidden = !isDesktop && !drawerOpen

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        id="admin-sidebar"
        aria-label={t('admin.panel')}
        inert={sidebarHidden}
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-surface transition-transform duration-300 motion-reduce:transition-none lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <BrandLink to="/admin" />
          {!isDesktop && (
            <Button variant="ghost" iconOnly icon={X} aria-label={t('admin.closeMenu')} onClick={() => setDrawerOpen(false)} />
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.filter((item) => item.roles.includes(user.role) && (!item.materials || user.role === 'admin' || user.can_manage_materials)).map(({ to, end, label, icon: Icon }) => (
            <Tooltip key={to} side="right" className="w-full" content={t(label.replace('admin.nav.', 'tips.nav.'))}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-medium transition-colors ${
                    isActive
                      ? 'bg-surface-3 text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary-500'
                      : 'text-fg-2 hover:bg-white/5 hover:text-fg'
                  }`
                }
              >
                <Icon className="size-5" aria-hidden="true" />
                {t(label)}
              </NavLink>
            </Tooltip>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <Tooltip side="right" className="w-full" content={t('tips.nav.backToSite')}>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-fg-2 hover:bg-white/5 hover:text-fg"
            >
              <ExternalLink className="size-5" aria-hidden="true" />
              {t('common.backToSite')}
            </a>
          </Tooltip>
        </div>
      </aside>

      {drawerOpen && !isDesktop && (
        <div className="fixed inset-0 z-30 bg-black/60" aria-hidden="true" onClick={() => setDrawerOpen(false)} />
      )}

      <div className="min-w-0">
        <header className="glass sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line px-4 sm:px-6">
          {!isDesktop && (
            <Button
              variant="ghost"
              iconOnly
              icon={Menu}
              aria-label={t('admin.openMenu')}
              aria-expanded={drawerOpen}
              aria-controls="admin-sidebar"
              onClick={() => setDrawerOpen(true)}
            />
          )}
          <span className="truncate text-fg-2">{t('admin.panel')}</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-48 truncate text-sm text-fg-2 sm:inline">{user.name}</span>
            <Button variant="ghost" size="sm" icon={LogOut} loading={loggingOut} tooltip={t('tips.nav.logout')} onClick={handleLogout}>
              {t('auth.logout')}
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
