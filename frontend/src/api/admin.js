import { toFormData } from '../lib/formData.js'
import { api } from './client.js'

// Admin catalog management (architecture §8). File uploads go as multipart;
// updates with files use POST + _method=PUT because browsers can't send files with PUT.

const send = (url, values, method = 'post') =>
  api.post(url, toFormData(method === 'put' ? { ...values, _method: 'PUT' } : values)).then((r) => r.data)

// Courses
export const listCourses = (params) => api.get('/admin/courses', { params }).then((r) => r.data)
export const getCourse = (id) => api.get(`/admin/courses/${id}`).then((r) => r.data)
export const createCourse = (values) => send('/admin/courses', values)
export const updateCourse = (id, values) => send(`/admin/courses/${id}`, values, 'put')
export const archiveCourse = (id) => api.delete(`/admin/courses/${id}`)

// Categories
export const listCategories = () => api.get('/admin/categories').then((r) => r.data)
export const createCategory = (values) => api.post('/admin/categories', values).then((r) => r.data)
export const updateCategory = (id, values) => api.put(`/admin/categories/${id}`, values).then((r) => r.data)
export const deleteCategory = (id) => api.delete(`/admin/categories/${id}`)

// Teachers
export const listTeachers = () => api.get('/admin/teachers').then((r) => r.data)
export const createTeacher = (values) => send('/admin/teachers', values)
export const updateTeacher = (id, values) => send(`/admin/teachers/${id}`, values, 'put')
export const deleteTeacher = (id) => api.delete(`/admin/teachers/${id}`)

// Payment methods
export const listPaymentMethods = () => api.get('/admin/payment-methods').then((r) => r.data)
export const createPaymentMethod = (values) => send('/admin/payment-methods', values)
export const updatePaymentMethod = (id, values) => send(`/admin/payment-methods/${id}`, values, 'put')
export const deletePaymentMethod = (id) => api.delete(`/admin/payment-methods/${id}`)

// Settings
export const getSettings = () => api.get('/admin/settings').then((r) => r.data)
export const updateSettings = (values) => api.put('/admin/settings', values).then((r) => r.data)
