import { api, ensureCsrfCookie } from './client.js'

/** The logged-in user, or null for guests. */
export async function fetchMe() {
  const { data } = await api.get('/auth/me')
  return data.user
}

export async function login({ mobile, password, remember }) {
  await ensureCsrfCookie()
  const { data } = await api.post('/auth/login', { mobile, password, remember })
  return data.user
}

export async function logout() {
  await api.post('/auth/logout')
}

export async function sendOtp({ mobile, purpose }) {
  await ensureCsrfCookie()
  const { data } = await api.post('/auth/otp/send', { mobile, purpose })
  return data
}

export async function verifyOtp({ mobile, code, purpose }) {
  await ensureCsrfCookie()
  const { data } = await api.post('/auth/otp/verify', { mobile, code, purpose })
  return data
}

export async function registerUser(payload) {
  await ensureCsrfCookie()
  const { data } = await api.post('/auth/register', payload)
  return data.user
}

export async function resetPassword({ verification_token, password, password_confirmation }) {
  await ensureCsrfCookie()
  const { data } = await api.post('/auth/password/reset', {
    verification_token,
    password,
    password_confirmation,
  })
  return data.user
}
