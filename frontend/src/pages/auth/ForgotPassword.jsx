import { useMutation } from '@tanstack/react-query'
import { CircleAlert, Eye, EyeOff, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { resetPassword, sendOtp, verifyOtp } from '../../api/auth.js'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import OtpInput from '../../components/ui/OtpInput.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { errorMessage } from '../../lib/errors.js'
import { normalizeMobile } from '../../lib/mobile.js'

export default function ForgotPassword() {
  const { login: setAuthUser } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState(1)
  const [mobile, setMobile] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [verificationToken, setVerificationToken] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [formError, setFormError] = useState(null)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  // Step 1: Send OTP
  const sendOtpMutation = useMutation({
    mutationFn: () => sendOtp({ mobile: normalizeMobile(mobile), purpose: 'password_reset' }),
    onSuccess: (data) => {
      setFormError(null)
      setResendCooldown(data.cooldown_seconds || 60)
      setStep(2)
    },
    onError: (err) => setFormError(errorMessage(err)),
  })

  // Step 2: Verify OTP
  const verifyOtpMutation = useMutation({
    mutationFn: () => verifyOtp({ mobile: normalizeMobile(mobile), code: otpCode, purpose: 'password_reset' }),
    onSuccess: (data) => {
      setFormError(null)
      setVerificationToken(data.verification_token)
      setStep(3)
    },
    onError: (err) => setFormError(errorMessage(err)),
  })

  // Step 3: Reset Password
  const resetMutation = useMutation({
    mutationFn: () =>
      resetPassword({
        verification_token: verificationToken,
        password,
        password_confirmation: passwordConfirmation,
      }),
    onSuccess: (user) => {
      setAuthUser(user)
      navigate('/', { replace: true })
    },
    onError: (err) => setFormError(errorMessage(err)),
  })

  const handleStep1Submit = (e) => {
    e.preventDefault()
    setFormError(null)
    const normalized = normalizeMobile(mobile)
    if (!normalized) {
      setFormError(t('validation.mobile'))
      return
    }
    sendOtpMutation.mutate()
  }

  const handleStep2Submit = (e) => {
    e.preventDefault()
    setFormError(null)
    if (otpCode.length !== 6) {
      setFormError(t('auth.enterOtp'))
      return
    }
    verifyOtpMutation.mutate()
  }

  const handleStep3Submit = (e) => {
    e.preventDefault()
    setFormError(null)
    if (password.length < 8) {
      setFormError(t('validation.maxLength', { max: 8 }).replace('সর্বোচ্চ', 'কমপক্ষে'))
      return
    }
    if (password !== passwordConfirmation) {
      setFormError('উভয় পাসওয়ার্ড একই হতে হবে।')
      return
    }
    resetMutation.mutate()
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">{t('auth.forgotTitle')}</h1>
      <p className="mt-1 text-sm text-fg-2">{t('auth.forgotSubtitle')}</p>

      {formError && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-danger/10 p-3 text-sm text-danger">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* Step 1: Mobile */}
      {step === 1 && (
        <form onSubmit={handleStep1Submit} className="mt-5 space-y-4" noValidate>
          <Field id="mobile" label={t('auth.mobile')} required>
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
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                autoFocus
              />
            </div>
          </Field>

          <Button type="submit" variant="gradient" size="lg" className="w-full" loading={sendOtpMutation.isPending}>
            {sendOtpMutation.isPending ? t('auth.sendingOtp') : t('auth.sendOtp')}
          </Button>
        </form>
      )}

      {/* Step 2: OTP */}
      {step === 2 && (
        <form onSubmit={handleStep2Submit} className="mt-5 space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-fg-2 mb-2">{t('auth.enterOtp')}</label>
            <OtpInput value={otpCode} onChange={setOtpCode} />
            <p className="mt-2 text-xs text-fg-muted">{t('auth.otpHint')}</p>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-fg-muted">
              {resendCooldown > 0
                ? t('auth.resendIn', { seconds: resendCooldown })
                : ''}
            </span>
            {resendCooldown <= 0 && (
              <button
                type="button"
                onClick={() => sendOtpMutation.mutate()}
                disabled={sendOtpMutation.isPending}
                className="inline-flex items-center gap-1 text-secondary-400 hover:underline focus:outline-none"
              >
                <RotateCw className="size-3" aria-hidden="true" />
                {t('auth.resendOtp')}
              </button>
            )}
          </div>

          <Button type="submit" variant="gradient" size="lg" className="w-full" loading={verifyOtpMutation.isPending}>
            {verifyOtpMutation.isPending ? t('auth.verifyingOtp') : t('auth.verifyOtp')}
          </Button>
        </form>
      )}

      {/* Step 3: New Password */}
      {step === 3 && (
        <form onSubmit={handleStep3Submit} className="mt-5 space-y-4" noValidate>
          <Field id="password" label={t('auth.newPassword')} required>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
              <Button
                variant="ghost"
                iconOnly
                icon={showPassword ? EyeOff : Eye}
                className="absolute inset-y-0 right-0"
                aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
                onClick={() => setShowPassword((s) => !s)}
              />
            </div>
          </Field>

          <Field id="password_confirmation" label={t('auth.confirmPassword')} required>
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
            />
          </Field>

          <Button type="submit" variant="gradient" size="lg" className="w-full" loading={resetMutation.isPending}>
            {resetMutation.isPending ? t('common.saving') : t('auth.resetPassword')}
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-line/60 pt-4 text-center text-sm text-fg-muted">
        <Link to="/login" className="font-semibold text-secondary-400 hover:underline">
          ← {t('auth.loginLink')}
        </Link>
      </div>
    </AuthLayout>
  )
}
