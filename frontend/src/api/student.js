import { api } from './client.js'

export async function fetchCheckout(slug) {
  const { data } = await api.get(`/courses/${slug}/checkout`)
  return data
}

export async function submitPayment(slug, formData) {
  const { data } = await api.post(`/courses/${slug}/payments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function enrollFree(slug) {
  const { data } = await api.post(`/courses/${slug}/enroll-free`)
  return data
}

export async function fetchMyCourses() {
  const { data } = await api.get('/me/courses')
  return data.data ?? data
}

export async function fetchMyPayments() {
  const { data } = await api.get('/me/payments')
  return data.data ?? data
}

export async function fetchProfile() {
  const { data } = await api.get('/me/profile')
  return data.user ?? data
}

export async function updateProfile(payload) {
  const { data } = await api.put('/me/profile', payload)
  return data
}

export async function updatePassword(payload) {
  const { data } = await api.put('/me/password', payload)
  return data
}
