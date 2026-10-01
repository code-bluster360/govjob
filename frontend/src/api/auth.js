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
