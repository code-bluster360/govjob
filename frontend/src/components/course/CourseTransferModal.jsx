import { useEffect, useState } from 'react'
import { api } from '../../api/client.js'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import { Input, Select } from '../ui/inputs.jsx'
import { formatTaka } from '../../lib/format.js'

export default function CourseTransferModal({ student, enrollment, onClose, onSaved }) {
  const [courses, setCourses] = useState([])
  const [course, setCourse] = useState('')
  const [amount, setAmount] = useState('0')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [requestId] = useState(() => crypto.randomUUID())
  useEffect(() => {
    api.get('/admin/transfer-courses').then(r => setCourses(r.data.data)).catch(() => setError('Could not load destination courses. Close and try again.'))
  }, [])
  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api.post(`/admin/students/${student.id}/transfer`, { enrollment_id: enrollment.id, from_course_id: enrollment.course_id, course_id: Number(course), additional_amount: Number(amount || 0), note: note.trim() || null, request_id: requestId })
      onSaved(student.id)
    } catch (err) { setError(Object.values(err.response?.data?.errors ?? {}).flat().join(' ') || err.response?.data?.message || 'Transfer failed. Please try again.') }
    finally { setBusy(false) }
  }
  return <Modal open title="Transfer student to another course" onClose={() => !busy && onClose()}>
    <form onSubmit={submit} className="space-y-4">
      <p><strong>{student.name}</strong><span className="mt-1 block text-sm text-fg-muted">From: {enrollment.course?.title}</span></p>
      <label className="block space-y-2 text-sm">Destination course<Select required value={course} disabled={busy} onChange={e => setCourse(e.target.value)}><option value="">Choose a course</option>{courses.filter(c => !student.enrollments.some(e => e.course_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></label>
      <label className="block space-y-2 text-sm">Additional money received (৳, optional)<Input type="number" min="0" max="2147483647" step="1" value={amount} disabled={busy} onChange={e => setAmount(e.target.value)} /></label>
      <label className="block space-y-2 text-sm">Note / payment reference<Input maxLength={500} value={note} disabled={busy} onChange={e => setNote(e.target.value)} /></label>
      <div className="rounded-xl border border-line bg-surface-2 p-3 text-sm">Previously paid: {formatTaka(enrollment.paid_amount)}<br />Total after transfer: {formatTaka(Number(enrollment.paid_amount) + Number(amount || 0))}<p className="mt-2 text-fg-muted">The old course access will be removed and the new course access granted. This records money already received; it does not collect a payment.</p></div>
      {error && <p role="alert" className="text-sm text-danger-400">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" loading={busy} disabled={!course}>Confirm transfer</Button></div>
    </form>
  </Modal>
}
