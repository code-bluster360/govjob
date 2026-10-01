// Mirrors App\Support\Mobile: Bangladeshi numbers are stored as 01XXXXXXXXX.

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯'

export function toLatinDigits(value) {
  return String(value ?? '').replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)))
}

/** 01XXXXXXXXX, or null when the input is not a valid Bangladeshi mobile number. */
export function normalizeMobile(value) {
  let digits = toLatinDigits(value).replace(/\D+/g, '')
  if (digits.length === 13 && digits.startsWith('880')) digits = digits.slice(2)
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null
}
