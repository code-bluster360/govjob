import { isAdminPath } from '../lang/locale.js'

// All number, money and date formatting (theme.md §3.2).
// Public pages use Bangla digits; identifiers use Latin digits; the admin panel is fully English.

const TIME_ZONE = 'Asia/Dhaka'

const locale = (latin) => (isAdminPath() ? 'en-GB' : latin ? 'bn-BD-u-nu-latn' : 'bn-BD')

const numberFormats = {
  bn: new Intl.NumberFormat(locale(false)),
  latin: new Intl.NumberFormat(locale(true)),
}

export function formatNumber(value, { latin = false } = {}) {
  if (value === null || value === undefined || value === '') return ''
  return numberFormats[latin || isAdminPath() ? 'latin' : 'bn'].format(Number(value))
}

/** ৳৪,৫০০ on public pages, ৳ 4,500 in the admin panel. */
export function formatMoney(amount, { latin = false } = {}) {
  if (amount === null || amount === undefined || amount === '') return ''
  return latin || isAdminPath() ? `৳ ${formatNumber(amount, { latin: true })}` : `৳${formatNumber(amount)}`
}

export const formatTaka = formatMoney

/** "১৫ নভেম্বর, ২০২৬" (or Latin digits), optionally with the time. */
export function formatDate(value, { latin = false, withTime = false } = {}) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(locale(latin), {
    timeZone: TIME_ZONE,
    dateStyle: 'long',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(date)
}

/** API ISO timestamp (already in +06:00) → value for <input type="datetime-local">. */
export function toDateTimeInput(iso) {
  return iso ? iso.slice(0, 16) : ''
}

/** "2 MB" style sizes for upload limits. */
export function formatFileSize(kilobytes) {
  return kilobytes >= 1024 ? `${formatNumber(kilobytes / 1024)} MB` : `${formatNumber(kilobytes)} KB`
}
