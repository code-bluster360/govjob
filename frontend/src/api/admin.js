import { toFormData } from '../lib/formData.js'
import { api } from './client.js'

// Admin catalog management (architecture §8). File uploads go as multipart;
// updates with files use POST + _method=PUT because browsers can't send files with PUT.

const send = (url, values, method = 'post') =>
  api.post(url, toFormData(method === 'put' ? { ...values, _method: 'PUT' } : values)).then((r) => r.data)

// Dashboard
export const getDashboardStats = () => api.get('/admin/dashboard').then((r) => r.data)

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

// Form responses (payment submissions)
export const listFormResponses = (params) => api.get('/admin/form-responses', { params }).then((r) => r.data)
export const getFormResponse = (id) => api.get(`/admin/form-responses/${id}`).then((r) => r.data)
export const getReviewEvents = (id) => api.get(`/admin/form-responses/${id}/review-events`).then((r) => r.data)
export const correctAmount = (id, { amount, reason }) =>
  api.patch(`/admin/form-responses/${id}/amount`, { amount, reason }).then((r) => r.data)
export const approveFormResponse = (id) => api.post(`/admin/form-responses/${id}/approve`).then((r) => r.data)
export const rejectFormResponse = (id, { reason }) =>
  api.post(`/admin/form-responses/${id}/reject`, { reason }).then((r) => r.data)
export const unapproveFormResponse = (id) => api.post(`/admin/form-responses/${id}/unapprove`).then((r) => r.data)
export const fetchScreenshotBlob = async (id) => {
  const response = await api.get(`/admin/form-responses/${id}/screenshot`, { responseType: 'blob' })
  return URL.createObjectURL(response.data)
}

// Payment forms list
export const listPaymentForms = () => api.get('/admin/payment-forms').then((r) => r.data)

// Enrollments
export const listEnrollments = (params) => api.get('/admin/enrollments', { params }).then((r) => r.data)
export const updateFbJoined = (id, fb_joined) =>
  api.patch(`/admin/enrollments/${id}/fb-joined`, { fb_joined }).then((r) => r.data)

// Reports
export const getEnrollmentReport = (params) => api.get('/admin/reports/enrollments', { params }).then((r) => r.data)
export const downloadEnrollmentReportCsv = async (params) => {
  const response = await api.get('/admin/reports/enrollments', {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  })
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `enrollments-report-${new Date().toISOString().split('T')[0]}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Students
export const listStudents = (params) => api.get('/admin/students', { params }).then((r) => r.data)
export const getStudent = (id) => api.get(`/admin/students/${id}`).then((r) => r.data)
export const toggleBlockStudent = (id) => api.post(`/admin/students/${id}/block`).then((r) => r.data)
export const resetStudentPassword = (id, password) =>
  api.post(`/admin/students/${id}/reset-password`, { password }).then((r) => r.data)
export const manualEnrollStudent = (id, { course_id, paid_amount, note }) =>
  api.post(`/admin/students/${id}/enrollments`, { course_id, paid_amount, note }).then((r) => r.data)

// Staff
export const listStaff = () => api.get('/admin/staff').then((r) => r.data)
export const createStaff = (values) => api.post('/admin/staff', values).then((r) => r.data)
export const updateStaff = (id, values) => api.put(`/admin/staff/${id}`, values).then((r) => r.data)
export const toggleStaffStatus = (id) => api.post(`/admin/staff/${id}/toggle-status`).then((r) => r.data)

// Free videos
export const listAdminFreeVideos = (params) => api.get('/admin/free-videos', { params }).then((r) => r.data)
export const createFreeVideo = (values) => api.post('/admin/free-videos', values).then((r) => r.data)
export const updateFreeVideo = (id, values) => api.put(`/admin/free-videos/${id}`, values).then((r) => r.data)
export const deleteFreeVideo = (id) => api.delete(`/admin/free-videos/${id}`)
