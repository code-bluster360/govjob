import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, CircleAlert, Eye, EyeOff, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { registerUser, sendOtp, verifyOtp } from '../../api/auth.js'
import { fetchCategories } from '../../api/public.js'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import OtpInput from '../../components/ui/OtpInput.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { errorMessage } from '../../lib/errors.js'
import { normalizeMobile } from '../../lib/mobile.js'

const SIGNUP_STORAGE_KEY = 'govjob_signup'

export default function Signup() {
  const { login: setAuthUser } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')

  // Step 1..4
  const [step, setStep] = useState(1)
  const [mobile, setMobile] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [verificationToken, setVerificationToken] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  // Step 3 (in memory only, never in storage)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Step 4
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [facebookUrl, setFacebookUrl] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])

  const [formError, setFormError] = useState(null)

  // Load top-level categories for preparation chips
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  })

  // Resume on refresh if verification token exists in sessionStorage (architecture §7.2)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SIGNUP_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.verification_token && parsed.mobile) {
          setMobile(parsed.mobile)
          setVerificationToken(parsed.verification_token)
          setStep(3) // Resume at password step
        }
      }
    } catch {
      sessionStorage.removeItem(SIGNUP_STORAGE_KEY)
    }
  }, [])

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  // Step 1: Send OTP
  const sendOtpMutation = useMutation({
    mutationFn: () => sendOtp({ mobile: normalizeMobile(mobile), purpose: 'signup' }),
    onSuccess: (data) => {
      setFormError(null)
      setResendCooldown(data.cooldown_seconds || 60)
      setStep(2)
    },
    onError: (err) => setFormError(errorMessage(err)),
  })

  // Step 2: Verify OTP
  const verifyOtpMutation = useMutation({
    mutationFn: () => verifyOtp({ mobile: normalizeMobile(mobile), code: otpCode, purpose: 'signup' }),
    onSuccess: (data) => {
      setFormError(null)
      setVerificationToken(data.verification_token)
      sessionStorage.setItem(
        SIGNUP_STORAGE_KEY,
        JSON.stringify({ step: 3, mobile: normalizeMobile(mobile), verification_token: data.verification_token }),
      )
      setStep(3)
    },
    onError: (err) => setFormError(errorMessage(err)),
  })

  // Step 4: Complete Registration
  const registerMutation = useMutation({
    mutationFn: () =>
      registerUser({
        verification_token: verificationToken,
        password,
        password_confirmation: passwordConfirmation,
        name: name.trim(),
        age: age ? Number(age) : null,
        facebook_url: facebookUrl.trim() || null,
        preparing_for: selectedCategories,
      }),
    onSuccess: (user) => {
      sessionStorage.removeItem(SIGNUP_STORAGE_KEY)
      setAuthUser(user)
      navigate(next && next.startsWith('/') ? next : '/', { replace: true })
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
    setStep(4)
  }

  const handleStep4Submit = (e) => {
    e.preventDefault()
    setFormError(null)
    if (!name.trim()) {
      setFormError(t('validation.required'))
      return
    }
    registerMutation.mutate()
  }

  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    )
  }

  const steps = [
    { num: 1, label: t('auth.stepMobile') },
    { num: 2, label: t('auth.stepOtp') },
    { num: 3, label: t('auth.stepPassword') },
    { num: 4, label: t('auth.stepProfile') },
  ]

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">{t('auth.signupTitle')}</h1>
      <p className="mt-1 text-sm text-fg-2">{t('auth.signupSubtitle')}</p>

      {/* Stepper (theme.md §5.8) */}
      <nav aria-label="Signup Progress" className="mt-6 border-y border-line py-3">
        <ol className="flex items-center justify-between text-xs font-medium">
          {steps.map((s) => {
            const isDone = step > s.num
            const isCurrent = step === s.num

            return (
              <li key={s.num} className="flex items-center gap-1.5" aria-current={isCurrent ? 'step' : undefined}>
                <span
                  className={`grid size-6 place-items-center rounded-full text-xs font-bold transition-colors ${
                    isDone
                      ? 'bg-primary-500 text-ink'
                      : isCurrent
                        ? 'border-2 border-secondary-400 bg-secondary-950 text-secondary-300'
                        : 'border border-line-strong text-fg-muted'
                  }`}
                >
                  {isDone ? <Check className="size-3.5 stroke-[3]" aria-hidden="true" /> : s.num}
                </span>
                <span className={`hidden sm:inline ${isCurrent ? 'text-fg font-semibold' : 'text-fg-muted'}`}>
                  {s.label.split(' ')[1]}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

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

      {/* Step 3: Password */}
      {step === 3 && (
        <form onSubmit={handleStep3Submit} className="mt-5 space-y-4" noValidate>
          <Field id="password" label={t('auth.password')} required>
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

          <Button type="submit" variant="gradient" size="lg" className="w-full">
            পরবর্তী ধাপ →
          </Button>
        </form>
      )}

      {/* Step 4: Personal Info & Category Chips */}
      {step === 4 && (
        <form onSubmit={handleStep4Submit} className="mt-5 space-y-4" noValidate>
          <Field id="name" label={t('auth.name')} required>
            <Input
              type="text"
              autoComplete="name"
              placeholder={t('auth.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </Field>

          <Field id="age" label={t('auth.age')}>
            <Input
              type="number"
              min={15}
              max={100}
              placeholder={t('auth.agePlaceholder')}
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </Field>

          <Field id="facebook_url" label={t('auth.facebookUrl')}>
            <Input
              type="url"
              placeholder={t('auth.facebookPlaceholder')}
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
            />
          </Field>

          {/* Preparing for chips */}
          {categories.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-fg-2">
                {t('auth.preparingFor')}
              </label>
              <p className="text-xs text-fg-muted mb-2">{t('auth.preparingForHint')}</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.id)
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'border border-primary-500 bg-primary-950 text-primary-300 font-semibold'
                          : 'border border-line bg-surface-2 text-fg-2 hover:border-line-strong hover:text-fg'
                      }`}
                    >
                      {isSelected ? `✓ ${cat.name}` : cat.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <Button type="submit" variant="gradient" size="lg" className="w-full" loading={registerMutation.isPending}>
            {registerMutation.isPending ? t('auth.completing') : t('auth.completeSignup')}
          </Button>
        </form>
      )}

      {/* Footer link */}
      <div className="mt-6 border-t border-line/60 pt-4 text-center text-sm text-fg-muted">
        <span>{t('auth.hasAccount')} </span>
        <Link to="/login" className="font-semibold text-secondary-400 hover:underline">
          {t('auth.loginLink')}
        </Link>
      </div>
    </AuthLayout>
  )
}
