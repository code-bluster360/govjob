import axios from 'axios'

// Same-origin Sanctum SPA auth: the session cookie travels automatically and
// axios copies the XSRF-TOKEN cookie into the X-XSRF-TOKEN header.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE ?? '/api/v1',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

let csrfCookie = null

/** Fetches the CSRF cookie once; writes wait for it. */
export function ensureCsrfCookie() {
  csrfCookie ??= axios.get('/sanctum/csrf-cookie', { withCredentials: true }).catch((error) => {
    csrfCookie = null
    throw error
  })
  return csrfCookie
}

const SAFE_METHODS = ['get', 'head', 'options']

api.interceptors.request.use(async (config) => {
  if (!SAFE_METHODS.includes((config.method ?? 'get').toLowerCase())) {
    await ensureCsrfCookie()
  }
  return config
})

// 419 = expired CSRF token (e.g. after the session timed out): refresh it and retry once
api.interceptors.response.use(undefined, async (error) => {
  const { response, config } = error

  if (response?.status === 419 && config && !config.retriedAfterCsrf) {
    csrfCookie = null
    await ensureCsrfCookie()
    return api({ ...config, retriedAfterCsrf: true })
  }

  return Promise.reject(error)
})
