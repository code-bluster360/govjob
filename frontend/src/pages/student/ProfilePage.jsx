import { Lock, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchCategories } from '../../api/public.js'
import { fetchProfile, updatePassword, updateProfile } from '../../api/student.js'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import { SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'

export default function ProfilePage() {
  const { refreshUser } = useAuth()

  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState([])

  // Profile fields
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [age, setAge] = useState('')
  const [facebookUrl, setFacebookUrl] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileErrors, setProfileErrors] = useState({})

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [savingPwd, setSavingPwd] = useState(false)
  const [pwdErrors, setPwdErrors] = useState({})

  useEffect(() => {
    Promise.all([fetchProfile(), fetchCategories()])
      .then(([userData, catData]) => {
        setName(userData.name ?? '')
        setMobile(userData.mobile ?? '')
        setAge(userData.age ? String(userData.age) : '')
        setFacebookUrl(userData.facebook_url ?? '')
        const prepIds = (userData.preparations ?? []).map((c) => c.id)
        setSelectedCategories(prepIds)
        setCategories(catData)
      })
      .catch(() => toast.error(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }, [])

  function toggleCategory(catId) {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    )
  }

  async function handleProfileSubmit(e) {
    e.preventDefault()
    setProfileErrors({})

    if (!name.trim()) {
      setProfileErrors({ name: t('validation.required') })
      return
    }

    setSavingProfile(true)
    try {
      await updateProfile({
        name: name.trim(),
        age: age ? Number(age) : null,
        facebook_url: facebookUrl.trim() || null,
        preparing_for: selectedCategories,
      })
      await refreshUser?.()
      toast.success(t('student.profileUpdated'))
    } catch (err) {
      const resp = err.response?.data
      if (resp?.errors) {
        const mapped = {}
        for (const [key, msgs] of Object.entries(resp.errors)) {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs
        }
        setProfileErrors(mapped)
      }
      toast.error(resp?.message ?? t('errors.generic'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    setPwdErrors({})

    const errs = {}
    if (!currentPassword) errs.current_password = t('validation.required')
    if (!newPwd) errs.password = t('validation.required')
    if (newPwd.length < 8) errs.password = 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন'
    if (newPwd !== confirmPwd) errs.password_confirmation = 'পাসওয়ার্ড দুটি মিলছে না'

    if (Object.keys(errs).length > 0) {
      setPwdErrors(errs)
      return
    }

    setSavingPwd(true)
    try {
      await updatePassword({
        current_password: currentPassword,
        password: newPwd,
        password_confirmation: confirmPwd,
      })
      setCurrentPassword('')
      setNewPwd('')
      setConfirmPwd('')
      toast.success(t('student.passwordUpdated'))
    } catch (err) {
      const resp = err.response?.data
      if (resp?.errors) {
        const mapped = {}
        for (const [key, msgs] of Object.entries(resp.errors)) {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs
        }
        setPwdErrors(mapped)
      }
      toast.error(resp?.message ?? t('errors.generic'))
    } finally {
      setSavingPwd(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <SkeletonList rows={6} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-fg md:text-3xl">{t('student.profileTitle')}</h1>
        <p className="mt-1 text-fg-muted">{t('student.profileSubtitle')}</p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Profile Info Form */}
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
            <User className="size-5 text-primary-400" />
            <h2 className="font-bold text-fg">{t('student.basicInfo')}</h2>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <Field id="mobile" label={t('student.mobile')} hint="মোবাইল নম্বর পরিবর্তনযোগ্য নয়">
              <Input id="mobile" value={mobile} disabled className="opacity-70" />
            </Field>

            <Field id="name" label={t('student.name')} error={profileErrors.name} required>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(profileErrors.name)}
              />
            </Field>

            <Field id="age" label={t('student.age')} error={profileErrors.age}>
              <Input
                id="age"
                type="number"
                min={15}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={t('student.agePlaceholder')}
                aria-invalid={Boolean(profileErrors.age)}
              />
            </Field>

            <Field
              id="facebookUrl"
              label={t('student.facebookProfileUrl')}
              hint={t('student.facebookProfileHint')}
              error={profileErrors.facebook_url}
            >
              <Input
                id="facebookUrl"
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="https://facebook.com/your.profile"
                aria-invalid={Boolean(profileErrors.facebook_url)}
              />
            </Field>

            {categories.length > 0 && (
              <div>
                <label className="mb-2 block text-sm font-medium text-fg">
                  {t('student.targetExams')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = selectedCategories.includes(cat.id)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-primary-500 bg-primary-500/20 text-primary-300'
                            : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {cat.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <Button type="submit" disabled={savingProfile} className="mt-4 w-full">
              {savingProfile ? t('common.saving') : t('student.updateProfileBtn')}
            </Button>
          </form>
        </Card>

        {/* Change Password Form */}
        <Card className="h-fit p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
            <Lock className="size-5 text-accent-400" />
            <h2 className="font-bold text-fg">{t('student.passwordChange')}</h2>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <Field
              id="currentPassword"
              label={t('student.currentPassword')}
              error={pwdErrors.current_password}
              required
            >
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                aria-invalid={Boolean(pwdErrors.current_password)}
              />
            </Field>

            <Field
              id="newPassword"
              label={t('student.newPassword')}
              error={pwdErrors.password}
              hint="কমপক্ষে ৮ অক্ষর"
              required
            >
              <Input
                id="newPassword"
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                aria-invalid={Boolean(pwdErrors.password)}
              />
            </Field>

            <Field
              id="confirmPassword"
              label={t('student.confirmPassword')}
              error={pwdErrors.password_confirmation}
              required
            >
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                aria-invalid={Boolean(pwdErrors.password_confirmation)}
              />
            </Field>

            <Button
              type="submit"
              variant="secondary"
              disabled={savingPwd}
              className="mt-4 w-full"
            >
              {savingPwd ? t('common.saving') : t('student.updatePasswordBtn')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
