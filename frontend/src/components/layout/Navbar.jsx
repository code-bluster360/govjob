import { LogOut, Menu, User, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import Avatar from '../ui/Avatar.jsx'
import Button from '../ui/Button.jsx'
import { BrandLink } from './Brand.jsx'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const handleLogout = async () => {
    setDropdownOpen(false)
    setMobileMenuOpen(false)
    await logout()
    navigate('/')
  }

  const isStaffOrAdmin = user && (user.role === 'admin' || user.role === 'staff')

  const navLinkClass = ({ isActive }) =>
    `relative flex items-center h-full px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'text-primary-400 after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-primary-500'
        : 'text-fg-2 hover:text-fg'
    }`

  const mobileLinkClass = ({ isActive }) =>
    `block px-4 py-3 rounded-xl text-base font-medium transition-colors ${
      isActive ? 'bg-primary-950 text-primary-400' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
    }`

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] md:h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <BrandLink size="size-9" />

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden h-full items-center gap-2 md:flex" aria-label="Main Navigation">
          <NavLink to="/courses" className={navLinkClass}>
            {t('nav.allCourses')}
          </NavLink>
          <NavLink to="/free-classes" className={navLinkClass}>
            {t('nav.freeClasses')}
          </NavLink>
          <NavLink to={user ? '/my-courses' : '/login?next=/my-courses'} className={navLinkClass}>
            {t('nav.myCourses')}
          </NavLink>
        </nav>

        {/* Right: Auth Slot (Desktop) */}
        <div className="hidden md:flex md:items-center md:gap-3">
          {!user ? (
            <Link to="/login">
              <Button variant="gradient" size="sm" className="font-semibold">
                {t('nav.loginSignup')}
              </Button>
            </Link>
          ) : isStaffOrAdmin ? (
            <div className="relative flex items-center gap-2">
              <Link to="/admin">
                <Button variant="primary" size="sm">
                  {t('nav.dashboard')}
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                icon={LogOut}
                aria-label={t('auth.logout')}
                onClick={handleLogout}
              />
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((open) => !open)}
                className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm font-medium text-fg hover:border-line-strong focus:outline-none focus:ring-2 focus:ring-secondary-400"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                <Avatar name={user.name} size="size-7" />
                <span className="max-w-[120px] truncate">{user.name}</span>
              </button>

              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    aria-hidden="true"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-card">
                    <Link
                      to="/my-courses"
                      onClick={() => setDropdownOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg"
                    >
                      <User className="size-4" aria-hidden="true" />
                      {t('nav.myCourses')}
                    </Link>
                    <Link
                      to="/my-payments"
                      onClick={() => setDropdownOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg"
                    >
                      <User className="size-4" aria-hidden="true" />
                      {t('student.myPaymentsTitle')}
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg"
                    >
                      <User className="size-4" aria-hidden="true" />
                      {t('nav.profile')}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger/10"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      {t('auth.logout')}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden">
          <Button
            variant="ghost"
            iconOnly
            icon={mobileMenuOpen ? X : Menu}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            onClick={() => setMobileMenuOpen((open) => !open)}
          />
        </div>
      </div>

      {/* Mobile Slide-down Sheet */}
      {mobileMenuOpen && (
        <div className="border-b border-line bg-surface px-4 py-4 md:hidden animate-in slide-in-from-top-2">
          <nav className="space-y-1" aria-label="Mobile Navigation">
            <NavLink to="/courses" onClick={() => setMobileMenuOpen(false)} className={mobileLinkClass}>
              {t('nav.allCourses')}
            </NavLink>
            <NavLink to="/free-classes" onClick={() => setMobileMenuOpen(false)} className={mobileLinkClass}>
              {t('nav.freeClasses')}
            </NavLink>
            <NavLink
              to={user ? '/my-courses' : '/login?next=/my-courses'}
              onClick={() => setMobileMenuOpen(false)}
              className={mobileLinkClass}
            >
              {t('nav.myCourses')}
            </NavLink>
            {user && (
              <>
                <NavLink to="/my-payments" onClick={() => setMobileMenuOpen(false)} className={mobileLinkClass}>
                  {t('student.myPaymentsTitle')}
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileMenuOpen(false)} className={mobileLinkClass}>
                  {t('nav.profile')}
                </NavLink>
              </>
            )}
          </nav>

          <div className="mt-4 border-t border-line pt-4">
            {!user ? (
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="gradient" size="md" className="w-full">
                  {t('nav.loginSignup')}
                </Button>
              </Link>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-2 py-1">
                  <Avatar name={user.name} size="size-8" />
                  <div className="truncate">
                    <div className="text-sm font-bold text-fg">{user.name}</div>
                    <div className="text-xs text-fg-muted">{user.mobile}</div>
                  </div>
                </div>

                {isStaffOrAdmin ? (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" size="md" className="w-full">
                      {t('nav.dashboard')}
                    </Button>
                  </Link>
                ) : null}

                <Button
                  variant="secondary"
                  size="md"
                  className="w-full text-danger border-danger/30"
                  icon={LogOut}
                  onClick={handleLogout}
                >
                  {t('auth.logout')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
