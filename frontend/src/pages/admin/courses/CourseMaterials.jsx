import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router'
import { BookOpen, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { materialCourses, getMaterials, saveMaterialItem, deleteMaterialItem, sortMaterialItems } from '../../../api/materials.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import Button from '../../../components/ui/Button.jsx'
import { Input, Select } from '../../../components/ui/inputs.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import PageHeader from '../../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../../components/ui/states.jsx'
import { errorMessage } from '../../../lib/errors.js'

const types = { youtube: 'YouTube class', video: 'Video link / upload', pdf: 'PDF', exam: 'Exam link', link: 'Other link', file: 'Other file' }
const inputLabel = 'block space-y-2 text-sm font-medium'

export default function CourseMaterials() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const allowed = user.role === 'admin' || user.can_manage_materials
  const client = useQueryClient()
  const [editor, setEditor] = useState(null)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const courses = useQuery({ queryKey: ['admin', 'material-courses', user.id], queryFn: materialCourses, enabled: allowed })
  const query = useQuery({ queryKey: ['admin', 'materials', user.id, id], queryFn: () => getMaterials(id, true), enabled: allowed && Boolean(id) })
  const subjects = query.isSuccess ? (query.data?.subjects ?? []) : []
  const refresh = () => client.invalidateQueries({ queryKey: ['admin', 'materials', user.id, id] })

  function edit(kind, item = {}, parentId) {
    setSaveError('')
    setEditor({ kind, id: item.id, title: item.title ?? '', description: item.description ?? '', is_published: item.is_published ?? false,
      course_subject_id: item.course_subject_id ?? parentId, course_topic_id: item.course_topic_id ?? parentId,
      type: item.type ?? 'youtube', url: item.url ?? '', file: null, file_name: item.file_name, mode: item.file_name ? 'file' : 'url' })
  }
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      const payload = { title: editor.title.trim() }
      if (editor.kind === 'topics') Object.assign(payload, { course_subject_id: editor.course_subject_id, description: editor.description, is_published: editor.is_published })
      if (editor.kind === 'resources') Object.assign(payload, { course_topic_id: editor.course_topic_id, type: editor.type, url: editor.mode === 'url' ? editor.url : '', file: editor.mode === 'file' ? editor.file : null })
      await saveMaterialItem(id, editor.kind, payload, editor.id)
      setEditor(null)
      await refresh()
      toast.success('Saved')
    } catch (error) {
      const errors = error.response?.data?.errors
      setSaveError(errors ? Object.values(errors).flat().join(' ') : errorMessage(error))
    } finally { setBusy(false) }
  }
  async function remove(kind, item) {
    if (!window.confirm(`Delete “${item.title}”? ${kind !== 'resources' ? 'All content and uploaded files inside will also be deleted.' : 'Any uploaded file will also be deleted.'}`)) return
    setBusy(true)
    try { await deleteMaterialItem(id, kind, item.id); await refresh(); toast.success('Deleted') }
    catch (error) { toast.error(errorMessage(error)) }
    finally { setBusy(false) }
  }
  async function move(kind, items, index, delta, parentId) {
    const next = items.map(item => item.id)
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    setBusy(true)
    try { await sortMaterialItems(id, kind, next, parentId); await refresh() }
    catch (error) { toast.error(errorMessage(error)); await refresh() }
    finally { setBusy(false) }
  }
  function actions(kind, item, items, index, parentId) {
    return <div className="flex flex-wrap items-center gap-1">
      <Button size="sm" variant="ghost" disabled={busy || index === 0} aria-label={`Move ${item.title} earlier`} onClick={() => move(kind, items, index, -1, parentId)}>Earlier</Button>
      <Button size="sm" variant="ghost" disabled={busy || index === items.length - 1} aria-label={`Move ${item.title} later`} onClick={() => move(kind, items, index, 1, parentId)}>Later</Button>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => edit(kind, item)}>Edit</Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(kind, item)}>Delete</Button>
    </div>
  }
  if (!allowed) return <EmptyState icon={BookOpen} title="Course materials access is not enabled for your account." />
  return <>
    <PageHeader title="Course materials" description="Organize subjects and classes, then add videos, PDFs, exams and other resources. Only published classes are visible to enrolled students." actions={id && <Button icon={Plus} disabled={busy} onClick={() => edit('subjects')}>Add subject</Button>} />
    <label className={`${inputLabel} mb-6`}>Course
      <Select value={id ?? ''} onChange={e => navigate(`/admin/course-materials/${e.target.value}`)}>
        <option value="">Choose a course</option>
        {courses.data?.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
      </Select>
    </label>
    {courses.isError && <ErrorState onRetry={courses.refetch} />}
    {id && query.isPending && <SkeletonList rows={3} />}
    {id && query.isError && <ErrorState onRetry={query.refetch} />}
    {id && query.isSuccess && subjects.length === 0 && <EmptyState icon={BookOpen} title="Start with a subject" ><p className="text-sm text-fg-muted">Create subjects and topics here without leaving the course.</p></EmptyState>}
    <div className="space-y-6">
      {subjects.map((subject, si) => <section key={subject.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm text-fg-muted">Subject</p><h2 className="text-xl font-bold break-words">{subject.title}</h2></div>
          {actions('subjects', subject, subjects, si)}
        </div>
        <div className="mt-4 space-y-4">
          {subject.topics.map((topic, ti) => <details key={topic.id} open className="rounded-xl border border-line bg-surface-2 p-4">
            <summary className="cursor-pointer text-lg font-semibold break-words">{topic.title} <span className={`ml-2 text-sm font-normal ${topic.is_published ? 'text-primary-400' : 'text-fg-muted'}`}>{topic.is_published ? 'Published' : 'Draft'}</span></summary>
            <div className="mt-3 flex flex-wrap justify-end">{actions('topics', topic, subject.topics, ti, subject.id)}</div>
            {topic.description && <p className="my-3 whitespace-pre-wrap text-sm text-fg-2">{topic.description}</p>}
            <ul className="mt-3 divide-y divide-line">
              {topic.materials.map((resource, ri) => <li key={resource.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="text-sm text-fg-muted">{types[resource.type]}</p><a className="font-medium text-primary-400 underline break-words" href={resource.download_url || resource.url} target="_blank" rel="noopener noreferrer">{resource.title}</a>{resource.file_name && <p className="text-sm text-fg-muted break-all">{resource.file_name} · {(resource.file_size / 1048576).toFixed(1)} MB</p>}</div>
                {actions('resources', resource, topic.materials, ri, topic.id)}
              </li>)}
            </ul>
            {!topic.materials.length && <p className="my-3 text-sm text-fg-muted">No resources yet. Add one or more videos, PDFs or exam links.</p>}
            <Button size="sm" variant="secondary" icon={Plus} disabled={busy} onClick={() => edit('resources', {}, topic.id)}>Add resource</Button>
          </details>)}
        </div>
        <Button className="mt-4" variant="secondary" icon={Plus} disabled={busy} onClick={() => edit('topics', {}, subject.id)}>Add topic / class</Button>
      </section>)}
    </div>
    {editor && <Modal open title={`${editor.id ? 'Edit' : 'Add'} ${editor.kind === 'subjects' ? 'subject' : editor.kind === 'topics' ? 'topic / class' : 'resource'}`} onClose={() => !busy && setEditor(null)}>
      <form onSubmit={save} className="space-y-4">
        <label className={inputLabel}>Name<Input autoFocus required maxLength={255} value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })} /></label>
        {editor.kind === 'topics' && <>
          <label className={inputLabel}>Subject<Select value={editor.course_subject_id} onChange={e => setEditor({ ...editor, course_subject_id: e.target.value })}>{subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.title}</option>)}</Select></label>
          <label className={inputLabel}>Class notes / description<textarea className="w-full rounded-xl border border-line bg-surface-2 p-3" rows={3} maxLength={5000} value={editor.description} onChange={e => setEditor({ ...editor, description: e.target.value })} /></label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={editor.is_published} onChange={e => setEditor({ ...editor, is_published: e.target.checked })} />Published — visible to enrolled students</label>
        </>}
        {editor.kind === 'resources' && <>
          <label className={inputLabel}>Topic / class<Select value={editor.course_topic_id} onChange={e => setEditor({ ...editor, course_topic_id: e.target.value })}>{subjects.map(subject => <optgroup key={subject.id} label={subject.title}>{subject.topics.map(topic => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</optgroup>)}</Select></label>
          <label className={inputLabel}>Resource type<Select value={editor.type} onChange={e => setEditor({ ...editor, type: e.target.value, file: null, file_name: null, url: '', mode: e.target.value === 'file' ? 'file' : 'url' })}>{Object.entries(types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>
          {['pdf', 'video', 'file'].includes(editor.type) && <label className={inputLabel}>Source<Select value={editor.mode} onChange={e => setEditor({ ...editor, mode: e.target.value, file: null })}><option value="url">External link</option><option value="file">Upload file</option></Select></label>}
          {editor.mode === 'url' ? <label className={inputLabel}>Link<Input type="url" required maxLength={2048} placeholder="https://…" value={editor.url} onChange={e => setEditor({ ...editor, url: e.target.value })} /></label> : <label className={inputLabel}>File (up to 50 MB)
            <input key={editor.type} className="block w-full rounded-xl border border-line p-3" type="file" required={!editor.file_name} accept={editor.type === 'pdf' ? '.pdf' : editor.type === 'video' ? '.mp4,.webm' : '.pdf,.zip,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png'} onChange={e => setEditor({ ...editor, file: e.target.files[0] })} />
            {editor.file_name && <span className="block text-fg-muted break-all">Current: {editor.file_name}. Leave empty to keep it.</span>}
          </label>}
        </>}
        {saveError && <p role="alert" className="text-sm text-danger-400">{saveError}</p>}
        <div className="flex justify-end gap-2"><Button variant="secondary" disabled={busy} onClick={() => setEditor(null)}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div>
      </form>
    </Modal>}
  </>
}
