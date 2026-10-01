import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import { FullPageLoader } from '../../components/layout/Brand.jsx'
import Button from '../../components/ui/Button.jsx'
import Field, { describedBy } from '../../components/ui/Field.jsx'
import { Checkbox, Input } from '../../components/ui/inputs.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { applyServerErrors, errorMessage } from '../../lib/errors.js'
import { normalizeMobile } from '../../lib/mobile.js'

const schema = z.object({
  mobile: z.string().refine((value) => normalizeMobile(value) !== null, t('validation.mobile')),
  password: z.string().min(1, t('validation.required')),
  remember: z.boolean(),
})

/** Only same-site paths are allowed as ?next= targets. */
function safeNext(value) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null
}

const homeFor = (user) => (user.role === 'admin' || user.role === 'staff' ? '/admin' : '/')

export default function Login() {
  const { user, isLoading, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { mobile: '', password: '', remember: true },
  })

  const mutation = useMutation({
    mutationFn: (values) => login({ ...values, mobile: normalizeMobile(values.mobile) }),
    onSuccess: (loggedIn) => navigate(next ?? homeFor(loggedIn), { replace: true }),
    onError: (error) => {
      if (!applyServerErrors(error, setError)) setError('root', { message: errorMessage(error) })
    },
  })

  if (isLoading) return <FullPageLoader />
  if (user && !mutation.isPending) return <Navigate to={next ?? homeFor(user)} replace />

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">{t('auth.loginTitle')}</h1>
      <p className="mt-1 text-fg-2">{t('auth.loginSubtitle')}</p>

      <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        {errors.root && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger/10 p-3 text-sm text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {errors.root.message}
          </p>
        )}

        <Field id="mobile" label={t('auth.mobile')} required error={errors.mobile?.message}>
          <div className="flex">
            <span
              lang="en"
              aria-hidden="true"
              className="inline-flex items-center rounded-l-xl border border-r-0 border-line-strong bg-surface-2 px-3 text-fg-2"
            >
              +88
            </span>
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder={t('auth.mobilePlaceholder')}
              className="rounded-l-none"
              {...register('mobile')}
              {...describedBy('mobile', { error: errors.mobile })}
            />
          </div>
        </Field>

        <Field id="password" label={t('auth.password')} required error={errors.password?.message}>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-12"
              {...register('password')}
              {...describedBy('password', { error: errors.password })}
            />
            <Button
              variant="ghost"
              iconOnly
              icon={showPassword ? EyeOff : Eye}
              className="absolute inset-y-0 right-0"
              aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((shown) => !shown)}
            />
          </div>
        </Field>

        <div className="flex items-center justify-between">
          <Checkbox id="remember" label={t('auth.remember')} {...register('remember')} />
          <Link to="/forgot-password" className="text-xs text-secondary-400 hover:underline">
            {t('auth.forgotLink')}
          </Link>
        </div>

        <Button type="submit" variant="gradient" size="lg" className="w-full" loading={mutation.isPending}>
          {mutation.isPending ? t('auth.submitting') : t('auth.submit')}
        </Button>
      </form>

      <div className="mt-6 border-t border-line/60 pt-4 text-center text-sm text-fg-muted">
        <span>{t('auth.noAccount')} </span>
        <Link to={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'} className="font-semibold text-secondary-400 hover:underline">
          {t('auth.signupLink')}
        </Link>
      </div>
    </AuthLayout>
  )
}
