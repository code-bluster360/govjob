import { t } from '../lang/bn.js'

/** A user-facing message for any failed API call (server messages are already Bangla). */
export function errorMessage(error, fallback = t('errors.generic')) {
  if (!error?.response) return t('errors.network')
  return error.response.data?.message || fallback
}

/**
 * Puts Laravel 422 validation errors onto react-hook-form fields. Errors on
 * items of scalar arrays ("teacher_ids.0") are shown on the array field itself.
 * Returns true when the error was a validation error.
 */
export function applyServerErrors(error, setError) {
  const errors = error?.response?.status === 422 ? error.response.data?.errors : null
  if (!errors) return false

  Object.entries(errors).forEach(([field, messages], index) => {
    const name = /\.\d+$/.test(field) ? field.replace(/\.\d+$/, '') : field
    setError(name, { type: 'server', message: messages[0] }, { shouldFocus: index === 0 })
  })

  return true
}
