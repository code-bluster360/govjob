import { api } from './client.js'

export async function fetchSite() {
  const { data } = await api.get('/site')
  return data
}

export async function fetchCategories() {
  const { data } = await api.get('/categories')
  return data.data ?? data
}

export async function fetchCourses(params = {}) {
  const { data } = await api.get('/courses', { params })
  return data
}

export async function fetchCourse(slug) {
  const { data } = await api.get(`/courses/${slug}`)
  return data
}

export async function fetchFreeVideos(params = {}) {
  const { data } = await api.get('/free-videos', { params })
  return data
}

export async function fetchPolicy(slug) {
  const { data } = await api.get(`/pages/${slug}`)
  return data
}

