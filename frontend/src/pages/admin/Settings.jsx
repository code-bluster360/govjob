import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  createPaymentMethod,
  deletePaymentMethod,
  getSettings,
  listPaymentMethods,
  updatePaymentMethod,
  updateSettings,
} from '../../api/admin.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field, { describedBy } from '../../components/ui/Field.jsx'
import FileInput from '../../components/ui/FileInput.jsx'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import RichTextEditor from '../../components/ui/RichTextEditor.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { t } from '../../lang/bn.js'
import { applyServerErrors, errorMessage } from '../../lib/errors.js'
import { toLatinDigits } from '../../lib/mobile.js'
import { queryKeys } from '../../lib/queryKeys.js'
import { IMAGE_TYPES, UPLOAD_LIMITS_KB } from '../../lib/uploads.js'
import { FORM_HEADER_MAX_CHARS, htmlText } from './courses/courseSchema.js'

const ACCOUNT_TYPES = ['personal', 'agent', 'merchant']
const accountDigits = (value) => toLatinDigits(value).replace(/\D+/g, '')

export default function Settings() {
  return (
    <>
      <PageHeader title={t('settings.title')} />
      <div className="mx-auto max-w-4xl space-y-6">
        <PaymentMethodsCard />
        <SiteSettings />
      </div>
    </>
  )
}

/* ----------------------------- Payment methods ----------------------------- */

const methodSchema = z
  .object({
    name: z.string().trim().min(1, t('validation.required')).max(50, t('validation.maxLength', { max: 50 })),
    account_number: z.string().refine((value) => value === '' || /^01[3-9]\d{8,9}$/.test(accountDigits(value)), t('validation.accountNumber')),
    account_type: z.enum(ACCOUNT_TYPES),
    instructions: z.string().max(2000, t('validation.maxLength', { max: 2000 })),
    logo: z.instanceof(File).nullable(),
    remove_logo: z.boolean(),
    is_active: z.boolean(),
    sort_order: z.string().regex(/^\d+$/, t('validation.integer')),
  })
  .refine((values) => !values.is_active || accountDigits(values.account_number) !== '', {
    path: ['account_number'],
    message: t('validation.accountNumberForActive'),
  })

function PaymentMethodsCard() {
  const queryClient = useQueryClient()
  const methods = useQuery({ queryKey: queryKeys.admin.paymentMethods, queryFn: listPaymentMethods })
  const [editing, setEditing] = useState(null)

  const remove = useMutation({
    mutationFn: (method) => deletePaymentMethod(method.id),
    onSuccess: () => {
      toast.success(t('settings.paymentMethods.deleted'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.paymentMethods })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card
      id="payment-methods"
      title={t('settings.paymentMethods.title')}
      description={t('settings.paymentMethods.hint')}
      actions={
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => setEditing({})}>
          {t('settings.paymentMethods.new')}
        </Button>
      }
    >
      {methods.isPending ? (
        <SkeletonList rows={3} rowClassName="h-16" />
      ) : methods.isError ? (
        <ErrorState onRetry={methods.refetch} />
      ) : methods.data.length === 0 ? (
        <EmptyState icon={Wallet} title={t('settings.paymentMethods.empty')} />
      ) : (
        <ul className="divide-y divide-line">
          {methods.data.map((method) => (
            <li key={method.id} className="flex flex-wrap items-center gap-3 py-3">
              {method.logo_url ? (
                <img src={method.logo_url} alt="" className="h-10 w-16 rounded-lg bg-white/90 object-contain p-1" />
              ) : (
                <span className="grid h-10 w-16 place-items-center rounded-lg bg-surface-3 text-sm font-semibold text-fg-2" aria-hidden="true">
                  {method.name.slice(0, 2)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  <span lang="en">{method.name}</span>{' '}
                  <span className="text-sm text-fg-muted">· {t(`settings.paymentMethods.types.${method.account_type}`)}</span>
                </p>
                <p className="text-sm tabular-nums text-fg-2">
                  {method.account_number ?? <span className="text-fg-muted">{t('settings.paymentMethods.notConfigured')}</span>}
                </p>
              </div>
              <Badge tone={method.is_usable ? 'success' : 'muted'}>{method.is_usable ? t('common.active') : t('common.inactive')}</Badge>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" icon={Pencil} aria-label={`${t('common.edit')}: ${method.name}`} onClick={() => setEditing({ method })}>
                  {t('common.edit')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  icon={Trash2}
                  aria-label={`${t('common.delete')}: ${method.name}`}
                  onClick={() => window.confirm(t('settings.paymentMethods.deleteConfirm', { name: method.name })) && remove.mutate(method)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.method ? t('settings.paymentMethods.editTitle') : t('settings.paymentMethods.createTitle')}
      >
        {editing && <PaymentMethodForm method={editing.method} onDone={() => setEditing(null)} />}
      </Modal>
    </Card>
  )
}

function PaymentMethodForm({ method, onDone }) {
  const queryClient = useQueryClient()
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(methodSchema),
    defaultValues: {
      name: method?.name ?? '',
      account_number: method?.account_number ?? '',
      account_type: method?.account_type ?? 'personal',
      instructions: method?.instructions ?? '',
      logo: null,
      remove_logo: false,
      is_active: method?.is_active ?? false,
      sort_order: String(method?.sort_order ?? 0),
    },
  })
  const logo = useWatch({ control, name: 'logo' })

  const save = useMutation({
    mutationFn: (values) => {
      const payload = {
        ...values,
        name: values.name.trim(),
        account_number: accountDigits(values.account_number) || null,
        instructions: values.instructions.trim() || null,
        logo: values.logo ?? undefined,
        sort_order: Number(values.sort_order),
      }
      return method ? updatePaymentMethod(method.id, payload) : createPaymentMethod(payload)
    },
    onSuccess: () => {
      toast.success(method ? t('settings.paymentMethods.updated') : t('settings.paymentMethods.created'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.paymentMethods })
      onDone()
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(errorMessage(error))
    },
  })

  return (
    <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="method-name" label={t('settings.paymentMethods.name')} required error={errors.name?.message}>
          <Input
            autoFocus
            lang="en"
            placeholder={t('settings.paymentMethods.namePlaceholder')}
            {...register('name')}
            {...describedBy('method-name', { error: errors.name })}
          />
        </Field>
        <Field id="method-number" label={t('settings.paymentMethods.accountNumber')} error={errors.account_number?.message}>
          <Input
            type="tel"
            inputMode="numeric"
            placeholder="01XXXXXXXXX"
            className="tabular-nums"
            {...register('account_number')}
            {...describedBy('method-number', { error: errors.account_number })}
          />
        </Field>
      </div>
      <Field id="method-type" label={t('settings.paymentMethods.accountType')} required error={errors.account_type?.message}>
        <Select {...register('account_type')} {...describedBy('method-type', { error: errors.account_type })}>
          {ACCOUNT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`settings.paymentMethods.types.${type}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id="method-instructions"
        label={t('settings.paymentMethods.instructions')}
        hint={t('settings.paymentMethods.instructionsHint')}
        error={errors.instructions?.message}
      >
        <Textarea rows={3} {...register('instructions')} {...describedBy('method-instructions', { error: errors.instructions, hint: true })} />
      </Field>
      <Field id="method-logo" label={t('settings.paymentMethods.logo')} hint={t('settings.paymentMethods.logoHint')} error={errors.logo?.message}>
        <Controller
          name="logo"
          control={control}
          render={({ field }) => (
            <FileInput
              accept={IMAGE_TYPES}
              maxKb={UPLOAD_LIMITS_KB.logo}
              file={field.value}
              onFileChange={field.onChange}
              onError={(message) => (message ? setError('logo', { message }) : clearErrors('logo'))}
              existingUrl={method?.logo_url}
              previewClassName="h-16 w-32 bg-white/90 object-contain p-1"
              {...describedBy('method-logo', { error: errors.logo, hint: true })}
            />
          )}
        />
        {method?.logo_url && !logo && <Checkbox id="method-remove-logo" className="mt-2" label={t('common.remove')} {...register('remove_logo')} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr] sm:items-end">
        <Field id="method-order" label={t('common.sortOrder')} error={errors.sort_order?.message}>
          <Input type="number" min="0" inputMode="numeric" {...register('sort_order')} {...describedBy('method-order', { error: errors.sort_order })} />
        </Field>
        <Checkbox id="method-active" label={t('settings.paymentMethods.activeLabel')} {...register('is_active')} />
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

/* ----------------------- Contact, social, default header ----------------------- */

const optionalUrl = z.string().trim().refine((value) => value === '' || /^https:\/\/\S+$/i.test(value), t('validation.url'))

const siteSchema = z.object({
  contact: z.object({
    email: z.string().trim().refine((value) => value === '' || z.email().safeParse(value).success, t('validation.email')),
    phone: z.string().trim().max(20, t('validation.maxLength', { max: 20 })),
    whatsapp: z.string().trim().max(20, t('validation.maxLength', { max: 20 })),
    address: z.string().trim().max(300, t('validation.maxLength', { max: 300 })),
  }),
  social: z.object({ facebook_page: optionalUrl, youtube: optionalUrl }),
  checkout: z.object({
    default_form_header: z.string().refine((html) => htmlText(html).length <= FORM_HEADER_MAX_CHARS, t('validation.maxLength', { max: FORM_HEADER_MAX_CHARS })),
  }),
  policy: z.object({
    privacy: z.string().optional(),
    terms: z.string().optional(),
    refund: z.string().optional(),
  }),
})

const toForm = (settings) => ({
  contact: {
    email: settings.contact?.email ?? '',
    phone: settings.contact?.phone ?? '',
    whatsapp: settings.contact?.whatsapp ?? '',
    address: settings.contact?.address ?? '',
  },
  social: { facebook_page: settings.social?.facebook_page ?? '', youtube: settings.social?.youtube ?? '' },
  checkout: { default_form_header: settings.checkout?.default_form_header ?? '' },
  policy: {
    privacy: settings.policy?.privacy ?? '',
    terms: settings.policy?.terms ?? '',
    refund: settings.policy?.refund ?? '',
  },
})

function SiteSettings() {
  const queryClient = useQueryClient()
  const settings = useQuery({ queryKey: queryKeys.admin.settings, queryFn: getSettings })
  const {
    register,
    control,
    reset,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(siteSchema),
    defaultValues: toForm({ contact: {}, social: {}, checkout: {}, policy: {} }),
  })

  useEffect(() => {
    if (settings.data) reset(toForm(settings.data))
  }, [settings.data, reset])

  const save = useMutation({
    mutationFn: (values) => {
      const blankToNull = (group) => Object.fromEntries(Object.entries(group).map(([key, value]) => [key, value?.trim() === '' ? null : value?.trim()]))
      return updateSettings({
        contact: blankToNull(values.contact),
        social: blankToNull(values.social),
        checkout: { default_form_header: htmlText(values.checkout.default_form_header) ? values.checkout.default_form_header : null },
        policy: {
          privacy: htmlText(values.policy?.privacy) ? values.policy.privacy : null,
          terms: htmlText(values.policy?.terms) ? values.policy.terms : null,
          refund: htmlText(values.policy?.refund) ? values.policy.refund : null,
        },
      })
    },
    onSuccess: (saved) => {
      toast.success(t('settings.saved'))
      queryClient.setQueryData(queryKeys.admin.settings, saved)
    },
    onError: (error) => {
      toast.error(applyServerErrors(error, setError) ? t('errors.saveFailed') : errorMessage(error))
    },
  })

  if (settings.isPending) return <SkeletonList rows={2} rowClassName="h-56" />
  if (settings.isError) return <ErrorState onRetry={settings.refetch} />

  const text = (name, label, props = {}) => {
    const [group, key] = name.split('.')
    const error = errors[group]?.[key]
    const id = `setting-${group}-${key}`
    return (
      <Field id={id} label={label} error={error?.message}>
        <Input {...props} {...register(name)} {...describedBy(id, { error })} />
      </Field>
    )
  }

  return (
    <form noValidate className="space-y-6" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <Card id="contact" title={t('settings.contact.title')} description={t('settings.contact.hint')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('contact.email', t('settings.contact.email'), { type: 'email', lang: 'en' })}
          {text('contact.phone', t('settings.contact.phone'), { type: 'tel', inputMode: 'tel' })}
          {text('contact.whatsapp', t('settings.contact.whatsapp'), { type: 'tel', inputMode: 'tel' })}
          {text('contact.address', t('settings.contact.address'))}
          {text('social.facebook_page', t('settings.contact.facebookPage'), { type: 'url', lang: 'en', placeholder: 'https://facebook.com/...' })}
          {text('social.youtube', t('settings.contact.youtube'), { type: 'url', lang: 'en', placeholder: 'https://youtube.com/@...' })}
        </div>
      </Card>

      <Card id="default-form-header" title={t('settings.formHeader.title')} description={t('settings.formHeader.hint')}>
        <Field id="setting-default-header" error={errors.checkout?.default_form_header?.message}>
          <Controller
            name="checkout.default_form_header"
            control={control}
            render={({ field }) => (
              <RichTextEditor
                toolbar="basic"
                maxChars={FORM_HEADER_MAX_CHARS}
                value={field.value}
                onChange={field.onChange}
                aria-label={t('settings.formHeader.title')}
                {...describedBy('setting-default-header', { error: errors.checkout?.default_form_header })}
              />
            )}
          />
        </Field>
      </Card>

      <Card id="site-policies" title={t('settings.policies.title')} description={t('settings.policies.hint')}>
        <div className="space-y-6">
          <Field id="setting-policy-privacy" label={t('settings.policies.privacy')}>
            <Controller
              name="policy.privacy"
              control={control}
              render={({ field }) => (
                <RichTextEditor
                  toolbar="basic"
                  maxChars={50000}
                  value={field.value}
                  onChange={field.onChange}
                  aria-label={t('settings.policies.privacy')}
                />
              )}
            />
          </Field>

          <Field id="setting-policy-terms" label={t('settings.policies.terms')}>
            <Controller
              name="policy.terms"
              control={control}
              render={({ field }) => (
                <RichTextEditor
                  toolbar="basic"
                  maxChars={50000}
                  value={field.value}
                  onChange={field.onChange}
                  aria-label={t('settings.policies.terms')}
                />
              )}
            />
          </Field>

          <Field id="setting-policy-refund" label={t('settings.policies.refund')}>
            <Controller
              name="policy.refund"
              control={control}
              render={({ field }) => (
                <RichTextEditor
                  toolbar="basic"
                  maxChars={50000}
                  value={field.value}
                  onChange={field.onChange}
                  aria-label={t('settings.policies.refund')}
                />
              )}
            />
          </Field>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={save.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}
