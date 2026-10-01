import { Check, Copy, CreditCard, Info, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { fetchCheckout, submitPayment } from '../../api/student.js'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import FileInput from '../../components/ui/FileInput.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import { ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { formatTaka } from '../../lib/format.js'

export default function CheckoutPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  const [selectedMethodId, setSelectedMethodId] = useState(null)
  const [copied, setCopied] = useState(false)

  // Form inputs
  const [name, setName] = useState(user?.name ?? '')
  const [senderNumber, setSenderNumber] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [amount, setAmount] = useState('')
  const [screenshot, setScreenshot] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    fetchCheckout(slug)
      .then((res) => {
        if (ignore) return
        setData(res)
        setAmount(String(res.expected_amount ?? res.course?.effective_price ?? ''))
        if (res.payment_methods?.length > 0) {
          setSelectedMethodId(res.payment_methods[0].id)
        }
      })
      .catch((err) => {
        if (ignore) return
        const msg = err.response?.data?.message ?? t('errors.loadFailed')
        setError(msg)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [slug])

  const selectedMethod = data?.payment_methods?.find((m) => m.id === selectedMethodId)

  async function handleCopyNumber(num) {
    if (!num) return
    try {
      await navigator.clipboard.writeText(num)
      setCopied(true)
      toast.success('নম্বর কপি করা হয়েছে!')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('কপি করা সম্ভব হয়নি')
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFieldErrors({})

    const errs = {}
    if (!name.trim()) errs.name = t('validation.required')
    if (!selectedMethodId) errs.payment_method_id = t('validation.required')
    if (!senderNumber.trim()) errs.sender_number = t('validation.required')
    if (!transactionId.trim()) errs.transaction_id = t('validation.required')
    if (!amount || Number(amount) <= 0) errs.amount = t('validation.required')
    if (!screenshot) errs.screenshot = t('validation.required')

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }

    setSubmitting(true)
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('payment_method_id', selectedMethodId)
    formData.append('sender_number', senderNumber.trim())
    formData.append('transaction_id', transactionId.trim().toUpperCase())
    formData.append('amount', amount)
    formData.append('screenshot', screenshot)

    try {
      await submitPayment(slug, formData)
      setSubmitSuccess(true)
      toast.success(t('checkout.successTitle'))
    } catch (err) {
      const resp = err.response?.data
      if (resp?.errors) {
        const mapped = {}
        for (const [key, msgs] of Object.entries(resp.errors)) {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs
        }
        setFieldErrors(mapped)
      }
      toast.error(resp?.message ?? t('errors.generic'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <SkeletonList rows={6} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState message={error} onRetry={() => navigate(`/courses/${slug}`)} />
      </div>
    )
  }

  if (submitSuccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <Card className="p-8">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-primary-500/20 text-primary-400">
            <ShieldCheck className="size-10" />
          </div>
          <h1 className="text-2xl font-bold text-fg">{t('checkout.successTitle')}</h1>
          <p className="mt-3 text-fg-muted">{t('checkout.successMessage')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button onClick={() => navigate('/my-payments')}>
              {t('checkout.viewMyPayments')}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/my-courses')}>
              {t('checkout.viewMyCourses')}
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-fg md:text-3xl">{t('checkout.title')}</h1>
        <p className="mt-1 text-fg-muted">{t('checkout.subtitle')}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Guidelines & Payment Method selector */}
        <div className="space-y-6 lg:col-span-7">
          {/* Course Summary Card */}
          <Card className="p-5">
            <h2 className="text-lg font-semibold text-fg">{data.course.title}</h2>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-primary-400">
                {formatTaka(data.expected_amount)}
              </span>
              {data.course.offer_price && (
                <span className="text-sm text-fg-muted line-through">
                  {formatTaka(data.course.price)}
                </span>
              )}
              <span className="text-xs text-fg-muted">
                ({t('checkout.expectedAmount', { amount: data.expected_amount })})
              </span>
            </div>
            {data.payment_form?.form_no && (
              <p className="mt-2 text-xs text-fg-muted">
                ফর্ম নং #{data.payment_form.form_no}
              </p>
            )}
          </Card>

          {/* Resolved Header Description / Guidelines */}
          {data.header_description && (
            <div className="rounded-xl border border-secondary-500/20 bg-secondary-500/10 p-4 text-sm text-fg-2">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 size-5 shrink-0 text-secondary-400" />
                <div className="whitespace-pre-line">{data.header_description}</div>
              </div>
            </div>
          )}

          {/* Instruction Steps */}
          <Card className="p-5">
            <h3 className="flex items-center gap-2 font-medium text-fg">
              <CreditCard className="size-5 text-accent-400" />
              {t('checkout.paymentGuideline')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-fg-muted">
              <li>{t('checkout.step1')}</li>
              <li>{t('checkout.step2')}</li>
              <li>{t('checkout.step3')}</li>
            </ul>
            <div className="mt-4 rounded-lg bg-surface-2 p-3 text-xs text-warning">
              ⚠️ {t('checkout.sendMoneyNotice')}
            </div>
          </Card>

          {/* Payment Methods Selection */}
          <div>
            <h3 className="mb-3 text-sm font-medium text-fg-muted">
              {t('checkout.paymentFormHeading')} - মাধ্যম নির্বাচন করুন:
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.payment_methods.map((method) => {
                const isSelected = method.id === selectedMethodId
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedMethodId(method.id)}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-primary-500 bg-primary-500/10 text-fg ring-1 ring-primary-500'
                        : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg'
                    }`}
                  >
                    {method.logo_url ? (
                      <img src={method.logo_url} alt={method.name} className="size-8 object-contain" />
                    ) : (
                      <div className="flex size-8 items-center justify-center rounded-lg bg-surface-2 font-bold text-fg">
                        {method.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-fg">{method.name}</div>
                      <div className="text-xs text-fg-muted">
                        {method.account_type ? `(${method.account_type})` : ''}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Selected Method Details */}
            {selectedMethod && (
              <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs text-fg-muted">{t('checkout.receivingNumber')}:</span>
                    <div className="font-mono text-xl font-bold tracking-wider text-fg">
                      {selectedMethod.account_number}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleCopyNumber(selectedMethod.account_number)}
                  >
                    {copied ? <Check className="size-4 text-primary-400" /> : <Copy className="size-4" />}
                    <span>{copied ? 'কপি হয়েছে' : 'নম্বর কপি'}</span>
                  </Button>
                </div>

                {selectedMethod.instructions && (
                  <div className="mt-3 border-t border-line pt-3 text-xs text-fg-muted whitespace-pre-line">
                    <span className="font-medium text-fg-2">{t('checkout.instructions')}: </span>
                    {selectedMethod.instructions}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Submission Form */}
        <div className="lg:col-span-5">
          <Card className="sticky top-20 p-6">
            <h2 className="mb-4 text-lg font-bold text-fg">
              {t('checkout.paymentFormHeading')}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Field
                id="name"
                label={t('checkout.studentName')}
                error={fieldErrors.name}
                required
              >
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('checkout.studentNamePlaceholder')}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
              </Field>

              <Field
                id="senderNumber"
                label={t('checkout.senderNumber')}
                error={fieldErrors.sender_number}
                required
              >
                <Input
                  id="senderNumber"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder={t('checkout.senderNumberPlaceholder')}
                  aria-invalid={Boolean(fieldErrors.sender_number)}
                />
              </Field>

              <Field
                id="transactionId"
                label={t('checkout.transactionId')}
                error={fieldErrors.transaction_id}
                required
              >
                <Input
                  id="transactionId"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                  placeholder={t('checkout.transactionIdPlaceholder')}
                  className="font-mono uppercase"
                  aria-invalid={Boolean(fieldErrors.transaction_id)}
                />
              </Field>

              <Field
                id="amount"
                label={t('checkout.amountSent')}
                error={fieldErrors.amount}
                hint={t('checkout.expectedAmount', { amount: data.expected_amount })}
                required
              >
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={t('checkout.amountSentPlaceholder')}
                  aria-invalid={Boolean(fieldErrors.amount)}
                />
              </Field>

              <Field
                id="screenshot"
                label={t('checkout.screenshot')}
                error={fieldErrors.screenshot}
                hint={t('checkout.screenshotHint')}
                required
              >
                <FileInput
                  id="screenshot"
                  accept="image/jpeg,image/png,image/webp"
                  maxKb={5120}
                  file={screenshot}
                  onFileChange={setScreenshot}
                  onError={(err) => setFieldErrors((prev) => ({ ...prev, screenshot: err }))}
                  aria-invalid={Boolean(fieldErrors.screenshot)}
                />
              </Field>

              <Button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full"
              >
                {submitting ? t('checkout.submitting') : t('checkout.submitButton')}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}
