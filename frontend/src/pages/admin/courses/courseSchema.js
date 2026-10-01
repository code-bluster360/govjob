import { z } from 'zod'
import { t } from '../../../lang/bn.js'
import { toDateTimeInput } from '../../../lib/format.js'

// Mirrors App\Http\Requests\Admin\CourseRequest. Numbers and dates stay strings
// in the form and are converted in toCoursePayload().

export const FEATURE_ICONS = ['live', 'exam', 'sheet', 'solve', 'video', 'pdf', 'support', 'check']
export const FORM_HEADER_MAX_CHARS = 5000

const FACEBOOK_URL = /^https:\/\/((www|m|web)\.)?(facebook|fb)\.com\//i

/** Visible text of HTML, parsed in an inert document (nothing loads or runs). */
export function htmlText(html) {
  if (!html) return ''
  return (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').trim()
}

export const emptyCourse = {
  title: '',
  slug: '',
  category_id: '',
  sub_category_id: '',
  short_description: '',
  description: '',
  price: '',
  offer_price: '',
  offer_expires_at: '',
  enrollment_starts_at: '',
  enrollment_ends_at: '',
  class_starts_at: '',
  class_ends_at: '',
  teacher_ids: [],
  features: [{ text: '', icon: 'check' }],
  banner: null,
  syllabus: null,
  remove_syllabus: false,
  facebook_group_url: '',
  form_header_description: '',
  form_is_active: true,
  is_featured: false,
  sort_order: '0',
}

/** API course (Admin\CourseResource) → form values. */
export function courseToForm(course) {
  return {
    title: course.title,
    slug: course.slug,
    category_id: String(course.category_id),
    sub_category_id: course.sub_category_id ? String(course.sub_category_id) : '',
    short_description: course.short_description ?? '',
    description: course.description ?? '',
    price: String(course.price),
    offer_price: course.offer_price === null ? '' : String(course.offer_price),
    offer_expires_at: toDateTimeInput(course.offer_expires_at),
    enrollment_starts_at: toDateTimeInput(course.enrollment_starts_at),
    enrollment_ends_at: toDateTimeInput(course.enrollment_ends_at),
    class_starts_at: toDateTimeInput(course.class_starts_at),
    class_ends_at: toDateTimeInput(course.class_ends_at),
    teacher_ids: course.teacher_ids ?? [],
    features: course.features ?? [],
    banner: null,
    syllabus: null,
    remove_syllabus: false,
    facebook_group_url: course.facebook_group_url ?? '',
    form_header_description: course.payment_form?.header_description ?? '',
    form_is_active: course.payment_form?.is_active ?? true,
    is_featured: course.is_featured,
    sort_order: String(course.sort_order ?? 0),
  }
}

/** Form values → multipart payload for the API. New files only; empty strings become null. */
export function toCoursePayload(values, status) {
  const orNull = (value) => (value === '' ? null : value)

  return {
    title: values.title.trim(),
    slug: orNull(values.slug.trim()),
    category_id: Number(values.category_id),
    sub_category_id: values.sub_category_id ? Number(values.sub_category_id) : null,
    short_description: orNull(values.short_description.trim()),
    description: values.description,
    price: Number(values.price),
    offer_price: values.offer_price === '' ? null : Number(values.offer_price),
    offer_expires_at: orNull(values.offer_expires_at),
    enrollment_starts_at: values.enrollment_starts_at,
    enrollment_ends_at: orNull(values.enrollment_ends_at),
    class_starts_at: values.class_starts_at,
    class_ends_at: values.class_ends_at,
    teacher_ids: values.teacher_ids,
    features: values.features.map(({ text, icon }) => ({ text: text.trim(), icon })),
    banner: values.banner ?? undefined,
    syllabus: values.syllabus ?? undefined,
    remove_syllabus: values.remove_syllabus,
    facebook_group_url: values.facebook_group_url.trim(),
    form_header_description: htmlText(values.form_header_description) ? values.form_header_description : null,
    form_is_active: values.form_is_active,
    status,
    is_featured: values.is_featured,
    sort_order: Number(values.sort_order || 0),
  }
}

export function makeCourseSchema({ isEdit }) {
  const required = t('validation.required')
  const integer = t('validation.integer')

  return z
    .object({
      title: z.string().trim().min(1, required).max(200, t('validation.maxLength', { max: 200 })),
      slug: z.string().trim().max(220, t('validation.maxLength', { max: 220 })).regex(/^[a-z0-9-]*$/, t('validation.slug')),
      category_id: z.string().min(1, required),
      sub_category_id: z.string(),
      short_description: z.string().max(300, t('validation.maxLength', { max: 300 })),
      description: z.string().refine((html) => htmlText(html).length > 0, required),
      price: z.string().min(1, required).regex(/^\d+$/, integer),
      offer_price: z.string().regex(/^\d*$/, integer),
      offer_expires_at: z.string(),
      enrollment_starts_at: z.string().min(1, required),
      enrollment_ends_at: z.string(),
      class_starts_at: z.string().min(1, required),
      class_ends_at: z.string().min(1, required),
      teacher_ids: z.array(z.number()).min(1, t('validation.teachersRequired')),
      features: z
        .array(
          z.object({
            text: z.string().trim().min(1, required).max(200, t('validation.maxLength', { max: 200 })),
            icon: z.enum(FEATURE_ICONS),
          }),
        )
        .max(20),
      banner: z.instanceof(File).nullable(),
      syllabus: z.instanceof(File).nullable(),
      remove_syllabus: z.boolean(),
      facebook_group_url: z.string().trim().max(500).regex(FACEBOOK_URL, t('validation.facebookUrl')),
      form_header_description: z.string(),
      form_is_active: z.boolean(),
      is_featured: z.boolean(),
      sort_order: z.string().regex(/^\d+$/, integer),
    })
    .superRefine((values, ctx) => {
      const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message })
      const price = Number(values.price)
      const offer = values.offer_price === '' ? null : Number(values.offer_price)

      if (offer !== null && price === 0) issue('offer_price', t('validation.offerOnFree'))
      else if (offer !== null && offer >= price) issue('offer_price', t('validation.offerBelowPrice'))
      if (values.offer_expires_at && offer === null) issue('offer_expires_at', t('validation.offerExpiryNeedsOffer'))
      if (values.class_starts_at && values.class_ends_at && values.class_ends_at <= values.class_starts_at) {
        issue('class_ends_at', t('validation.classEndAfterStart'))
      }
      if (values.enrollment_ends_at && values.enrollment_starts_at && values.enrollment_ends_at < values.enrollment_starts_at) {
        issue('enrollment_ends_at', t('validation.enrollmentEndAfterStart'))
      }
      if (!isEdit && !values.banner) issue('banner', t('validation.bannerRequired'))
      if (htmlText(values.form_header_description).length > FORM_HEADER_MAX_CHARS) {
        issue('form_header_description', t('validation.maxLength', { max: FORM_HEADER_MAX_CHARS }))
      }
    })
}
