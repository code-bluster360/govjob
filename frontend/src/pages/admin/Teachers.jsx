import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GraduationCap, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { createTeacher, deleteTeacher, listTeachers, updateTeacher } from '../../api/admin.js'
import Avatar from '../../components/ui/Avatar.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Field, { describedBy } from '../../components/ui/Field.jsx'
import FileInput from '../../components/ui/FileInput.jsx'
import { Checkbox, Input } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import RichTextEditor from '../../components/ui/RichTextEditor.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { t } from '../../lang/bn.js'
import { applyServerErrors, errorMessage } from '../../lib/errors.js'
import { formatNumber } from '../../lib/format.js'
import { queryKeys } from '../../lib/queryKeys.js'
import { IMAGE_TYPES, UPLOAD_LIMITS_KB } from '../../lib/uploads.js'

// Built on use, not at import: t() returns English only once the /admin URL is active.
const makeSchema = () => z.object({
  name: z.string().trim().min(1, t('validation.required')).max(100, t('validation.maxLength', { max: 100 })),
  designation: z.string().max(150, t('validation.maxLength', { max: 150 })),
  qualifications: z.array(z.string()).max(10),
  bio: z.string(),
  photo: z.instanceof(File).nullable(),
  remove_photo: z.boolean(),
  sort_order: z.string().regex(/^\d+$/, t('validation.integer')),
  is_active: z.boolean(),
})

export default function Teachers() {
  const queryClient = useQueryClient()
  const teachers = useQuery({ queryKey: queryKeys.admin.teachers, queryFn: listTeachers })
  const [editing, setEditing] = useState(null) // { teacher } or {} for a new one

  const remove = useMutation({
    mutationFn: (teacher) => deleteTeacher(teacher.id),
    onSuccess: () => {
      toast.success(t('teachers.deleted'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.teachers })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <>
      <PageHeader
        title={t('teachers.title')}
        actions={
          <Button variant="gradient" icon={Plus} tooltip={t('tips.teachers.new')} onClick={() => setEditing({})}>
            {t('teachers.new')}
          </Button>
        }
      />

      {teachers.isPending ? (
        <SkeletonList rows={3} rowClassName="h-28" />
      ) : teachers.isError ? (
        <ErrorState onRetry={teachers.refetch} />
      ) : teachers.data.length === 0 ? (
        <EmptyState icon={GraduationCap} title={t('teachers.empty')} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {teachers.data.map((teacher) => (
            <li key={teacher.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <Avatar name={teacher.name} src={teacher.photo_url} className="size-14" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{teacher.name}</p>
                  {teacher.designation && <p className="truncate text-sm text-fg-muted">{teacher.designation}</p>}
                </div>
              </div>
              {teacher.qualifications.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {teacher.qualifications.map((qualification) => (
                    <li key={qualification}>
                      <Badge tone="info">{qualification}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-auto flex items-center gap-2 pt-4 text-sm text-fg-muted">
                <span>{t('teachers.courseCount', { count: formatNumber(teacher.courses_count ?? 0, { latin: true }) })}</span>
                {!teacher.is_active && <Badge>{t('common.inactive')}</Badge>}
                <span className="ml-auto flex gap-1">
                  <Button variant="ghost" size="sm" icon={Pencil} aria-label={`${t('common.edit')}: ${teacher.name}`} tooltip={t('tips.teachers.edit')} onClick={() => setEditing({ teacher })}>
                    {t('common.edit')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    icon={Trash2}
                    aria-label={`${t('common.delete')}: ${teacher.name}`}
                    tooltip={t('tips.teachers.delete')}
                    onClick={() => window.confirm(t('teachers.deleteConfirm', { name: teacher.name })) && remove.mutate(teacher)}
                  />
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        size="lg"
        title={editing?.teacher ? t('teachers.editTitle') : t('teachers.createTitle')}
      >
        {editing && <TeacherForm teacher={editing.teacher} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}

function TeacherForm({ teacher, onDone }) {
  const queryClient = useQueryClient()
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(makeSchema()),
    defaultValues: {
      name: teacher?.name ?? '',
      designation: teacher?.designation ?? '',
      qualifications: teacher?.qualifications ?? [],
      bio: teacher?.bio ?? '',
      photo: null,
      remove_photo: false,
      sort_order: String(teacher?.sort_order ?? 0),
      is_active: teacher?.is_active ?? true,
    },
  })
  const photo = useWatch({ control, name: 'photo' })

  const save = useMutation({
    mutationFn: (values) => {
      const payload = {
        ...values,
        name: values.name.trim(),
        designation: values.designation.trim() || null,
        // An empty array adds nothing to multipart data; null clears the list on the server
        qualifications: values.qualifications.length ? values.qualifications : null,
        bio: values.bio || null,
        photo: values.photo ?? undefined,
        sort_order: Number(values.sort_order),
      }
      return teacher ? updateTeacher(teacher.id, payload) : createTeacher(payload)
    },
    onSuccess: () => {
      toast.success(teacher ? t('teachers.updated') : t('teachers.created'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.teachers })
      onDone()
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(errorMessage(error))
    },
  })

  return (
    <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="teacher-name" label={t('teachers.name')} tip={t('tips.teachers.name')} required error={errors.name?.message}>
          <Input autoFocus {...register('name')} {...describedBy('teacher-name', { error: errors.name })} />
        </Field>
        <Field id="teacher-designation" label={t('teachers.designation')} tip={t('tips.teachers.designation')} error={errors.designation?.message}>
          <Input
            placeholder={t('teachers.designationPlaceholder')}
            {...register('designation')}
            {...describedBy('teacher-designation', { error: errors.designation })}
          />
        </Field>
      </div>

      <Field id="teacher-qualifications" label={t('teachers.qualifications')} tip={t('tips.teachers.qualifications')} hint={t('teachers.qualificationsHint')} error={errors.qualifications?.message}>
        <Controller
          name="qualifications"
          control={control}
          render={({ field }) => (
            <TagInput id="teacher-qualifications" value={field.value} onChange={field.onChange} placeholder={t('teachers.qualificationPlaceholder')} />
          )}
        />
      </Field>

      <Field id="teacher-bio" label={t('teachers.bio')} tip={t('tips.teachers.bio')} error={errors.bio?.message}>
        <Controller
          name="bio"
          control={control}
          render={({ field }) => (
            <RichTextEditor toolbar="basic" value={field.value} onChange={field.onChange} {...describedBy('teacher-bio', { error: errors.bio })} />
          )}
        />
      </Field>

      <Field id="teacher-photo" label={t('teachers.photo')} tip={t('tips.teachers.photo')} hint={t('teachers.photoHint')} error={errors.photo?.message}>
        <Controller
          name="photo"
          control={control}
          render={({ field }) => (
            <FileInput
              accept={IMAGE_TYPES}
              maxKb={UPLOAD_LIMITS_KB.photo}
              file={field.value}
              onFileChange={field.onChange}
              onError={(message) => (message ? setError('photo', { message }) : clearErrors('photo'))}
              existingUrl={teacher?.photo_url}
              previewClassName="aspect-square max-w-40"
              {...describedBy('teacher-photo', { error: errors.photo, hint: true })}
            />
          )}
        />
        {teacher?.photo_url && !photo && (
          <Checkbox
            id="teacher-remove-photo"
            className="mt-2"
            label={t('teachers.removePhoto')}
            tip={t('tips.teachers.removePhoto')}
            {...register('remove_photo')}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-[8rem_1fr] sm:items-end">
        <Field id="teacher-order" label={t('common.sortOrder')} tip={t('tips.teachers.sortOrder')} error={errors.sort_order?.message}>
          <Input type="number" min="0" inputMode="numeric" {...register('sort_order')} {...describedBy('teacher-order', { error: errors.sort_order })} />
        </Field>
        <Checkbox id="teacher-active" label={t('common.active')} tip={t('tips.teachers.active')} {...register('is_active')} />
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}

/** Chips for short text items: type and press Enter (or comma) to add. */
function TagInput({ id, value, onChange, placeholder }) {
  const [draft, setDraft] = useState('')

  function add() {
    const item = draft.trim()
    if (item && !value.includes(item) && value.length < 10) onChange([...value, item])
    setDraft('')
  }

  return (
    <div className="rounded-xl border border-line-strong bg-surface p-2 focus-within:border-secondary-400 focus-within:ring-3 focus-within:ring-secondary-400/30">
      {value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <li key={item} className="inline-flex items-center gap-1 rounded-full bg-secondary-900 py-0.5 pr-1 pl-3 text-sm text-secondary-400">
              {item}
              <button
                type="button"
                aria-label={`${t('common.remove')}: ${item}`}
                className="grid size-7 place-items-center rounded-full hover:bg-white/10"
                onClick={() => onChange(value.filter((existing) => existing !== item))}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        value={draft}
        placeholder={placeholder}
        className="min-h-9 w-full bg-transparent px-1 text-fg placeholder:text-fg-muted focus:outline-hidden"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault()
            add()
          }
        }}
      />
    </div>
  )
}
