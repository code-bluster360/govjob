import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ChevronDown, ChevronUp, Eye, EyeOff, Plus, Save, Send, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { createCourse, getCourse, listCategories, listTeachers, updateCourse } from '../../../api/admin.js'
import { FEATURE_ICON_COMPONENTS } from '../../../components/course/featureIcons.js'
import FormHeaderPanel from '../../../components/course/FormHeaderPanel.jsx'
import Avatar from '../../../components/ui/Avatar.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button, { ButtonLink } from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Field, { describedBy } from '../../../components/ui/Field.jsx'
import FileInput from '../../../components/ui/FileInput.jsx'
import { Checkbox, Input, Select, Textarea } from '../../../components/ui/inputs.jsx'
import PageHeader from '../../../components/ui/PageHeader.jsx'
import RichTextEditor from '../../../components/ui/RichTextEditor.jsx'
import Tooltip, { InfoTip } from '../../../components/ui/Tooltip.jsx'
import { ErrorState, SkeletonList } from '../../../components/ui/states.jsx'
import { t } from '../../../lang/bn.js'
import { applyServerErrors, errorMessage } from '../../../lib/errors.js'
import { queryKeys } from '../../../lib/queryKeys.js'
import { IMAGE_TYPES, UPLOAD_LIMITS_KB } from '../../../lib/uploads.js'
import {
  courseToForm,
  emptyCourse,
  FEATURE_ICONS,
  FORM_HEADER_MAX_CHARS,
  htmlText,
  makeCourseSchema,
  toCoursePayload,
} from './courseSchema.js'

/** Course create/edit (theme.md §5.13). The payment form is saved together with the course. */
export default function CourseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const course = useQuery({ queryKey: queryKeys.admin.course(id), queryFn: () => getCourse(id), enabled: isEdit })
  const categories = useQuery({ queryKey: queryKeys.admin.categories, queryFn: listCategories })
  const teachers = useQuery({ queryKey: queryKeys.admin.teachers, queryFn: listTeachers })

  const schema = useMemo(() => makeCourseSchema({ isEdit }), [isEdit])
  const form = useForm({ resolver: zodResolver(schema), defaultValues: emptyCourse })
  const { reset, setError, handleSubmit } = form

  useEffect(() => {
    if (course.data) reset(courseToForm(course.data))
  }, [course.data, reset])

  const save = useMutation({
    mutationFn: ({ values, status }) => {
      const payload = toCoursePayload(values, status)
      return isEdit ? updateCourse(id, payload) : createCourse(payload)
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
      queryClient.setQueryData(queryKeys.admin.course(saved.id), saved)
      if (isEdit) {
        toast.success(t('courses.updated'))
        reset(courseToForm(saved))
      } else {
        toast.success(t('courses.created'))
        navigate('/admin/courses', { replace: true })
      }
    },
    onError: (error) => {
      toast.error(applyServerErrors(error, setError) ? t('errors.saveFailed') : errorMessage(error))
    },
  })

  const submitAs = (status) =>
    handleSubmit(
      (values) => save.mutate({ values, status }),
      () => toast.error(t('errors.saveFailed')),
    )

  if (isEdit && course.isPending) return <SkeletonList rows={6} rowClassName="h-40" />
  if (isEdit && course.isError) return <ErrorState message={errorMessage(course.error)} onRetry={course.refetch} />

  const optionsLoading = categories.isPending || teachers.isPending

  return (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="pb-28">
      <PageHeader
        title={isEdit ? t('courses.editTitle') : t('courses.createTitle')}
        description={isEdit ? course.data.title : undefined}
        actions={
          <ButtonLink to="/admin/courses" variant="ghost" icon={ArrowLeft} tooltip={t('tips.courses.backToList')}>
            {t('courses.backToList')}
          </ButtonLink>
        }
      />

      {optionsLoading ? (
        <SkeletonList rows={4} rowClassName="h-40" />
      ) : categories.isError || teachers.isError ? (
        <ErrorState onRetry={() => (categories.refetch(), teachers.refetch())} />
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          <BasicSection form={form} categories={categories.data} />
          <PricingSection form={form} />
          <ScheduleSection form={form} />
          <TeachersSection form={form} teachers={teachers.data} />
          <MediaSection form={form} course={course.data} />
          <HighlightsSection form={form} />
          <FacebookSection form={form} />
          <PaymentFormSection form={form} formNo={course.data?.payment_form?.form_no} />
          <PublishingSection form={form} />
        </div>
      )}

      <div className="glass fixed inset-x-0 bottom-0 z-10 border-t border-line lg:left-[248px]">
        <div className="mx-auto flex max-w-4xl flex-wrap justify-end gap-3 px-4 py-3">
          <Button
            variant="secondary"
            icon={Save}
            disabled={save.isPending || optionsLoading}
            loading={save.isPending && save.variables?.status === 'draft'}
            tooltip={t('tips.courses.saveDraft')}
            onClick={submitAs('draft')}
          >
            {t('courses.saveDraft')}
          </Button>
          <Button
            variant="gradient"
            icon={Send}
            disabled={save.isPending || optionsLoading}
            loading={save.isPending && save.variables?.status === 'published'}
            tooltip={t('tips.courses.publish')}
            onClick={submitAs('published')}
          >
            {t('courses.publish')}
          </Button>
        </div>
      </div>
    </form>
  )
}

function BasicSection({ form, categories }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form
  const categoryId = useWatch({ control, name: 'category_id' })
  const subCategories = categories.find((category) => String(category.id) === categoryId)?.children ?? []

  return (
    <Card id="basic" number="1" title={t('courses.sections.basic')}>
      <div className="grid gap-4">
        <Field id="title" label={t('courses.fields.title')} tip={t('tips.courses.title')} required error={errors.title?.message}>
          <Input {...register('title')} {...describedBy('title', { error: errors.title })} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="category_id" label={t('courses.fields.category')} tip={t('tips.courses.category')} required error={errors.category_id?.message}>
            <Select
              {...register('category_id', { onChange: () => setValue('sub_category_id', '') })}
              {...describedBy('category_id', { error: errors.category_id })}
            >
              <option value="">{t('courses.fields.chooseCategory')}</option>
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {category.name}
                  {!category.is_active && ` (${t('common.inactive')})`}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="sub_category_id" label={t('courses.fields.subCategory')} tip={t('tips.courses.subCategory')} error={errors.sub_category_id?.message}>
            <Select
              disabled={subCategories.length === 0}
              {...register('sub_category_id')}
              {...describedBy('sub_category_id', { error: errors.sub_category_id })}
            >
              <option value="">{t('courses.fields.noSubCategory')}</option>
              {subCategories.map((sub) => (
                <option key={sub.id} value={String(sub.id)}>
                  {sub.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          id="short_description"
          label={t('courses.fields.shortDescription')}
          tip={t('tips.courses.shortDescription')}
          hint={t('courses.fields.shortDescriptionHint')}
          error={errors.short_description?.message}
        >
          <Textarea
            rows={2}
            {...register('short_description')}
            {...describedBy('short_description', { error: errors.short_description, hint: true })}
          />
        </Field>

        <Field id="description" label={t('courses.fields.description')} tip={t('tips.courses.description')} required error={errors.description?.message}>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <RichTextEditor value={field.value} onChange={field.onChange} {...describedBy('description', { error: errors.description })} />
            )}
          />
        </Field>
      </div>
    </Card>
  )
}

function PricingSection({ form }) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <Card id="pricing" number="2" title={t('courses.sections.pricing')}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="price" label={t('courses.fields.price')} tip={t('tips.courses.price')} required hint={t('courses.fields.priceHint')} error={errors.price?.message}>
          <Input
            type="number"
            inputMode="numeric"
            min="0"
            className="tabular-nums"
            {...register('price')}
            {...describedBy('price', { error: errors.price, hint: true })}
          />
        </Field>
        <Field id="offer_price" label={t('courses.fields.offerPrice')} tip={t('tips.courses.offerPrice')} error={errors.offer_price?.message}>
          <Input
            type="number"
            inputMode="numeric"
            min="1"
            className="tabular-nums"
            {...register('offer_price')}
            {...describedBy('offer_price', { error: errors.offer_price })}
          />
        </Field>
        <Field
          id="offer_expires_at"
          label={t('courses.fields.offerExpiresAt')}
          tip={t('tips.courses.offerExpiresAt')}
          hint={t('courses.fields.offerExpiresHint')}
          error={errors.offer_expires_at?.message}
        >
          <Input
            type="datetime-local"
            {...register('offer_expires_at')}
            {...describedBy('offer_expires_at', { error: errors.offer_expires_at, hint: true })}
          />
        </Field>
      </div>
    </Card>
  )
}

function ScheduleSection({ form }) {
  const {
    register,
    formState: { errors },
  } = form
  const fields = [
    ['enrollment_starts_at', 'enrollmentStartsAt', true],
    ['enrollment_ends_at', 'enrollmentEndsAt', false, 'enrollmentEndsHint'],
    ['class_starts_at', 'classStartsAt', true],
    ['class_ends_at', 'classEndsAt', true],
  ]

  return (
    <Card id="schedule" number="3" title={t('courses.sections.schedule')}>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label, required, hint]) => (
          <Field
            key={name}
            id={name}
            label={t(`courses.fields.${label}`)}
            tip={t(`tips.courses.${label}`)}
            required={required}
            hint={hint && t(`courses.fields.${hint}`)}
            error={errors[name]?.message}
          >
            <Input type="datetime-local" {...register(name)} {...describedBy(name, { error: errors[name], hint })} />
          </Field>
        ))}
      </div>
    </Card>
  )
}

function TeachersSection({ form, teachers }) {
  const {
    control,
    formState: { errors },
  } = form

  return (
    <Card id="teachers" number="4" title={t('courses.sections.teachers')}>
      {teachers.length === 0 ? (
        // A course needs a teacher, so with none in the system the required error must show here too.
        <div className={`rounded-xl border p-3 ${errors.teacher_ids ? 'border-danger' : 'border-transparent'}`}>
          <p className="text-fg-2">
            {t('courses.fields.noTeachers')}{' '}
            <Link to="/admin/teachers" className="text-primary-400 underline">
              {t('courses.fields.addTeachersLink')}
            </Link>
          </p>
          {errors.teacher_ids && (
            <p id="teacher_ids-error" role="alert" className="mt-2 text-sm text-danger">
              {errors.teacher_ids.message}
            </p>
          )}
        </div>
      ) : (
        <Controller
          name="teacher_ids"
          control={control}
          render={({ field }) => (
            <fieldset aria-describedby={errors.teacher_ids ? 'teacher_ids-error' : undefined}>
              <legend className="mb-3 flex items-center gap-1 text-sm font-medium text-fg-2">
                <span>
                  {t('courses.fields.teachers')}
                  <span className="text-danger" aria-hidden="true">
                    {' '}*
                  </span>
                </span>
                <InfoTip text={t('tips.courses.teachers')} />
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {teachers.map((teacher) => {
                  const checked = field.value.includes(teacher.id)
                  return (
                    <label
                      key={teacher.id}
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                        checked ? 'border-primary-500 bg-primary-950' : 'border-line bg-surface-2 hover:border-line-strong'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-primary-500"
                        checked={checked}
                        onChange={() =>
                          field.onChange(checked ? field.value.filter((teacherId) => teacherId !== teacher.id) : [...field.value, teacher.id])
                        }
                      />
                      <Avatar name={teacher.name} src={teacher.photo_url} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{teacher.name}</span>
                        {teacher.designation && <span className="block truncate text-sm text-fg-muted">{teacher.designation}</span>}
                      </span>
                      {!teacher.is_active && <Badge className="ml-auto">{t('common.inactive')}</Badge>}
                    </label>
                  )
                })}
              </div>
              {errors.teacher_ids && (
                <p id="teacher_ids-error" className="mt-2 text-sm text-danger">
                  {errors.teacher_ids.message}
                </p>
              )}
            </fieldset>
          )}
        />
      )}
    </Card>
  )
}

function MediaSection({ form, course }) {
  const {
    control,
    register,
    setError,
    clearErrors,
    formState: { errors },
  } = form
  const syllabus = useWatch({ control, name: 'syllabus' })

  const fileError = (name) => (message) => (message ? setError(name, { type: 'client', message }) : clearErrors(name))

  return (
    <Card id="media" number="5" title={t('courses.sections.media')}>
      <div className="grid gap-6">
        <Field id="banner" label={t('courses.fields.banner')} tip={t('tips.courses.banner')} required={!course} hint={t('courses.fields.bannerHint')} error={errors.banner?.message}>
          <Controller
            name="banner"
            control={control}
            render={({ field }) => (
              <FileInput
                accept={IMAGE_TYPES}
                maxKb={UPLOAD_LIMITS_KB.banner}
                file={field.value}
                onFileChange={field.onChange}
                onError={fileError('banner')}
                existingUrl={course?.banner_url}
                {...describedBy('banner', { error: errors.banner, hint: true })}
              />
            )}
          />
        </Field>

        <Field id="syllabus" label={t('courses.fields.syllabus')} tip={t('tips.courses.syllabus')} hint={t('courses.fields.syllabusHint')} error={errors.syllabus?.message}>
          <Controller
            name="syllabus"
            control={control}
            render={({ field }) => (
              <FileInput
                kind="pdf"
                accept="application/pdf"
                maxKb={UPLOAD_LIMITS_KB.syllabus}
                file={field.value}
                onFileChange={field.onChange}
                onError={fileError('syllabus')}
                existingUrl={course?.syllabus_url}
                existingLabel={t('courses.fields.currentSyllabus')}
                {...describedBy('syllabus', { error: errors.syllabus, hint: true })}
              />
            )}
          />
          {course?.syllabus_url && !syllabus && (
            <Checkbox
              id="remove_syllabus"
              className="mt-2"
              label={t('courses.fields.removeSyllabus')}
              tip={t('tips.courses.removeSyllabus')}
              {...register('remove_syllabus')}
            />
          )}
        </Field>
      </div>
    </Card>
  )
}

function HighlightsSection({ form }) {
  const {
    control,
    register,
    formState: { errors },
  } = form
  const { fields, append, remove, move } = useFieldArray({ control, name: 'features' })

  return (
    <Card id="highlights" number="6" title={t('courses.sections.highlights')} description={t('tips.courses.highlights')}>
      {fields.length === 0 && <p className="mb-3 text-fg-muted">{t('courses.fields.noFeatures')}</p>}
      <ol className="space-y-2">
        {fields.map((item, index) => {
          const error = errors.features?.[index]?.text
          return (
            <li key={item.id} className="rounded-xl border border-line bg-surface-2 p-2">
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <Controller
                  name={`features.${index}.icon`}
                  control={control}
                  render={({ field }) => {
                    const Icon = FEATURE_ICON_COMPONENTS[field.value] ?? FEATURE_ICON_COMPONENTS.check
                    return (
                      <div className="flex items-center gap-2">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-900 text-primary-400">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <Tooltip content={t('tips.courses.featureIcon')} className="w-36">
                          <Select aria-label={`${t('courses.fields.featureIcon')} ${index + 1}`} value={field.value} onChange={field.onChange}>
                            {FEATURE_ICONS.map((icon) => (
                              <option key={icon} value={icon}>
                                {t(`courses.featureIcons.${icon}`)}
                              </option>
                            ))}
                          </Select>
                        </Tooltip>
                      </div>
                    )
                  }}
                />
                <Input
                  aria-label={`${t('courses.fields.featureText')} ${index + 1}`}
                  placeholder={t('courses.fields.featurePlaceholder')}
                  className="min-w-0 flex-1"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `feature-${index}-error` : undefined}
                  {...register(`features.${index}.text`)}
                />
                <div className="flex">
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={ChevronUp}
                    aria-label={t('common.moveUp')}
                    tooltip={t('tips.courses.featureMoveUp')}
                    disabled={index === 0} onClick={() => move(index, index - 1)} />
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={ChevronDown}
                    aria-label={t('common.moveDown')}
                    tooltip={t('tips.courses.featureMoveDown')}
                    disabled={index === fields.length - 1}
                    onClick={() => move(index, index + 1)}
                  />
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={Trash2}
                    aria-label={t('common.remove')}
                    tooltip={t('tips.courses.featureRemove')}
                    onClick={() => remove(index)}
                  />
                </div>
              </div>
              {error && (
                <p id={`feature-${index}-error`} className="mt-1 px-1 text-sm text-danger">
                  {error.message}
                </p>
              )}
            </li>
          )
        })}
      </ol>
      <Button
        variant="secondary"
        size="sm"
        icon={Plus}
        className="mt-3"
        disabled={fields.length >= 20}
        tooltip={t('tips.courses.addFeature')}
        onClick={() => append({ text: '', icon: 'check' })}
      >
        {t('courses.fields.addFeature')}
      </Button>
    </Card>
  )
}

function FacebookSection({ form }) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <Card id="facebook" number="7" title={t('courses.sections.facebook')}>
      <Field
        id="facebook_group_url"
        label={t('courses.fields.facebookGroupUrl')}
        tip={t('tips.courses.facebookGroupUrl')}
        required
        hint={t('courses.fields.facebookGroupHint')}
        error={errors.facebook_group_url?.message}
      >
        <Input
          type="url"
          lang="en"
          placeholder="https://facebook.com/groups/..."
          {...register('facebook_group_url')}
          {...describedBy('facebook_group_url', { error: errors.facebook_group_url, hint: true })}
        />
      </Field>
    </Card>
  )
}

function PaymentFormSection({ form, formNo }) {
  const {
    control,
    register,
    formState: { errors },
  } = form
  const [showPreview, setShowPreview] = useState(false)
  const header = useWatch({ control, name: 'form_header_description' })

  return (
    <Card
      id="payment-form"
      number="8"
      title={t('courses.sections.paymentForm')}
      actions={
        <Badge tone={formNo ? 'info' : 'muted'}>
          <span className="tabular-nums">{formNo ? t('courses.fields.formNo', { no: formNo }) : t('courses.fields.formNoPending')}</span>
        </Badge>
      }
    >
      <Field
        id="form_header_description"
        label={t('courses.fields.formHeader')}
        tip={t('tips.courses.formHeader')}
        hint={t('courses.fields.formHeaderHint')}
        error={errors.form_header_description?.message}
      >
        <Controller
          name="form_header_description"
          control={control}
          render={({ field }) => (
            <RichTextEditor
              toolbar="basic"
              maxChars={FORM_HEADER_MAX_CHARS}
              value={field.value}
              onChange={field.onChange}
              {...describedBy('form_header_description', { error: errors.form_header_description, hint: true })}
            />
          )}
        />
      </Field>

      <Button
        variant="ghost"
        size="sm"
        icon={showPreview ? EyeOff : Eye}
        className="mt-2"
        aria-expanded={showPreview}
        aria-controls="form-header-preview"
        tooltip={t('tips.courses.formHeaderPreview')}
        onClick={() => setShowPreview((shown) => !shown)}
      >
        {showPreview ? t('common.hidePreview') : t('common.preview')}
      </Button>

      {showPreview && (
        <div id="form-header-preview" className="mt-3">
          <p className="mb-2 text-sm text-fg-muted">{t('courses.fields.previewTitle')}</p>
          {htmlText(header) ? <FormHeaderPanel html={header} /> : <p className="text-fg-muted">{t('courses.fields.noHeader')}</p>}
        </div>
      )}

      <Checkbox
        id="form_is_active"
        className="mt-4"
        label={t('courses.fields.formActive')}
        hint={t('courses.fields.formActiveHint')}
        tip={t('tips.courses.formActive')}
        {...register('form_is_active')}
      />
    </Card>
  )
}

function PublishingSection({ form }) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <Card id="publishing" number="9" title={t('courses.sections.publishing')}>
      <div className="grid gap-4">
        <Checkbox id="is_featured" label={t('courses.fields.featured')} tip={t('tips.courses.featured')} {...register('is_featured')} />
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <Field id="slug" label={t('common.slug')} tip={t('tips.courses.slug')} hint={t('common.slugHint')} error={errors.slug?.message}>
            <Input lang="en" {...register('slug')} {...describedBy('slug', { error: errors.slug, hint: true })} />
          </Field>
          <Field id="sort_order" label={t('common.sortOrder')} tip={t('tips.courses.sortOrder')} error={errors.sort_order?.message}>
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              className="tabular-nums"
              {...register('sort_order')}
              {...describedBy('sort_order', { error: errors.sort_order })}
            />
          </Field>
        </div>
      </div>
    </Card>
  )
}
