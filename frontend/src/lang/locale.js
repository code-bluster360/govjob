// The admin panel (/admin/*) is in English; everything else is in Bangla.
// Read from the URL at call time, so t() and the formatters always match the page being rendered.

export function isAdminPath() {
  return typeof window !== 'undefined' && /^\/admin(\/|$)/.test(window.location.pathname)
}
