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
