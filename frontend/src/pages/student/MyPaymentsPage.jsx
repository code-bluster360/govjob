import { AlertCircle, CheckCircle2, Clock, CreditCard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchMyPayments } from '../../api/student.js'
import Badge from '../../components/ui/Badge.jsx'
import Card from '../../components/ui/Card.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatTaka } from '../../lib/format.js'

export default function MyPaymentsPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchMyPayments()
      .then(setPayments)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }, [])

  function getStatusBadge(status) {
    switch (status) {
      case 'approved':
        return (
          <Badge variant="success" className="inline-flex items-center gap-1">
            <CheckCircle2 className="size-3.5" />
            <span>{t('student.statusApproved')}</span>
          </Badge>
        )
      case 'rejected':
        return (
          <Badge variant="danger" className="inline-flex items-center gap-1">
            <AlertCircle className="size-3.5" />
            <span>{t('student.statusRejected')}</span>
          </Badge>
        )
      default:
        return (
          <Badge variant="warning" className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            <span>{t('student.statusPending')}</span>
          </Badge>
        )
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-fg md:text-3xl">{t('student.myPaymentsTitle')}</h1>
          <p className="mt-1 text-fg-muted">{t('student.myPaymentsSubtitle')}</p>
        </div>
        <div>
          <Link
            to="/my-courses"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-fg hover:border-line-strong hover:bg-surface-2"
          >
            {t('student.myCoursesTitle')}
          </Link>
        </div>
      </div>

      {loading && <SkeletonList rows={4} />}

      {error && <ErrorState message={error} onRetry={() => window.location.reload()} />}

      {!loading && !error && payments.length === 0 && (
        <EmptyState icon={CreditCard} title={t('student.noPayments')}>
          <Link
            to="/courses"
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 font-medium text-surface transition hover:bg-primary-400"
          >
            {t('student.browseCourses')}
          </Link>
        </EmptyState>
      )}

      {!loading && !error && payments.length > 0 && (
        <div className="space-y-4">
          {payments.map((res) => (
            <Card key={res.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-fg">
                    <Link to={`/courses/${res.course.slug}`} className="hover:text-primary-400">
                      {res.course.title}
                    </Link>
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-fg-muted">
                    <span>{t('student.submittedAt', { date: formatDate(res.created_at) })}</span>
                    <span>•</span>
                    <span>{res.payment_method?.name ?? 'অনলাইন পেমেন্ট'}</span>
                    <span>•</span>
                    <span className="font-mono">TrxID: {res.transaction_id}</span>
                  </div>
                </div>

                <div>{getStatusBadge(res.status)}</div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between border-t border-line pt-3 text-sm">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-xs text-fg-muted">প্রদত্ত টাকা: </span>
                    <span className="font-bold text-primary-400">{formatTaka(res.amount)}</span>
                  </div>
                  {res.expected_amount && res.amount !== res.expected_amount && (
                    <div>
                      <span className="text-xs text-fg-muted">নির্ধারিত ফি: </span>
                      <span className="text-xs text-fg-muted">{formatTaka(res.expected_amount)}</span>
                    </div>
                  )}
                </div>

                {res.status === 'approved' && (
                  <Link
                    to="/my-courses"
                    className="text-xs font-semibold text-primary-400 hover:underline"
                  >
                    ফেসবুক গ্রুপে যোগ দিন →
                  </Link>
                )}
              </div>

              {res.status === 'rejected' && res.rejection_reason && (
                <div className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                  {t('student.rejectionReason', { reason: res.rejection_reason })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
