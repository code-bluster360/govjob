import { api } from './client.js'

export const materialCourses = async () => (await api.get('/admin/material-courses')).data.data
export const getMaterials = async (course, admin = false) => (await api.get(`${admin ? '/admin/courses' : '/me/courses'}/${course}/materials`)).data.data
export async function saveMaterialItem(course, kind, item, id) {
  const body = new FormData()
  Object.entries(item).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, typeof value === 'boolean' ? (value ? '1' : '0') : value)
  })
  return (await api.post(`/admin/courses/${course}/materials/${kind}${id ? `/${id}` : ''}`, body)).data.data
}
export const deleteMaterialItem = (course, kind, id) => api.delete(`/admin/courses/${course}/materials/${kind}/${id}`)
export const sortMaterialItems = (course, kind, ids, parent_id) => api.post(`/admin/courses/${course}/materials/${kind}/reorder`, { ids, parent_id })
