import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  BadgeDollarSign,
  BookOpen,
  CheckCircle,
  CircleAlert,
  Clock,
  FileCheck2,
  Plus,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { getDashboardStats, listPaymentMethods } from '../../api/admin.js'
import { ButtonLink } from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { InfoTip } from '../../components/ui/Tooltip.jsx'
import { Skeleton } from '../../components/ui/states.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { formatNumber, formatTaka } from '../../lib/format.js'
import { queryKeys } from '../../lib/queryKeys.js'

function StatCard({ icon: Icon, label, tip, value, loading, color = 'text-primary-400' }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2 text-sm text-fg-2">
        <Icon className={`size-5 ${color}`} aria-hidden="true" />
        {label}
        <InfoTip text={tip} className="ml-auto" />
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-9 w-20" />
      ) : (
        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-fg md:text-3xl">
          {typeof value === 'string' ? value : formatNumber(value ?? 0, { latin: true })}
        </p>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const statsQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: getDashboardStats,
  })
  const methods = useQuery({
    queryKey: queryKeys.admin.paymentMethods,
    queryFn: listPaymentMethods,
  })

  const stats = statsQuery.data
  const usableMethods = methods.data?.filter((method) => method.is_usable).length
  const isAdmin = user?.role === 'admin'

  return (
    <>
      <PageHeader
        title={t('admin.welcome', { name: user.name })}
        description={t('admin.welcomeHint')}
      />

      {/* SMS Bypass Notice if enabled */}
      {stats?.sms_bypass_active && (
        <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl border border-secondary-500/40 bg-secondary-500/10 p-4 text-sm text-secondary-300">
          <AlertTriangle className="size-5 shrink-0 text-secondary-400" />
          <span>{t('admin.stats.smsBypass')}</span>
        </div>
      )}

      {/* Warning if no active payment methods */}
      {methods.isSuccess && usableMethods === 0 && (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4">
          <CircleAlert className="size-6 shrink-0 text-warning" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-fg">{t('admin.quick.noActiveMethod')}</p>
          <ButtonLink to="/admin/settings" variant="secondary" size="sm" icon={Wallet} tooltip={t('tips.dashboard.setupPayments')}>
            {t('admin.quick.setupPayments')}
          </ButtonLink>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          color="text-warning"
          label={t('admin.stats.pendingPayments')}
          tip={t('tips.dashboard.pendingPayments')}
          value={stats?.pending_payments}
          loading={statsQuery.isPending}
        />
        <StatCard
          icon={Users}
          color="text-primary-400"
          label={t('admin.stats.totalEnrollments')}
          tip={t('tips.dashboard.totalEnrollments')}
          value={stats?.total_enrollments}
          loading={statsQuery.isPending}
        />
        <StatCard
          icon={CheckCircle}
          color="text-secondary-400"
          label={t('admin.stats.pendingFb')}
          tip={t('tips.dashboard.pendingFb')}
          value={stats?.pending_fb_joined}
          loading={statsQuery.isPending}
        />
        {isAdmin && (
          <StatCard
            icon={BadgeDollarSign}
            color="text-accent-400"
            label={t('admin.stats.revenue')}
          tip={t('tips.dashboard.revenue')}
            value={stats?.total_revenue != null ? formatTaka(stats.total_revenue) : '—'}
            loading={statsQuery.isPending}
          />
        )}
        <StatCard
          icon={BookOpen}
          label={t('admin.stats.courses')}
          tip={t('tips.dashboard.courses')}
          value={stats?.total_courses}
          loading={statsQuery.isPending}
        />
        <StatCard
          icon={Wallet}
          label={t('admin.stats.paymentMethods')}
          tip={t('tips.dashboard.paymentMethods')}
          value={usableMethods}
          loading={methods.isPending}
        />
      </div>

      {/* Quick Action Cards */}
      <Card title={t('admin.quick.title')} className="mt-6">
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/admin/form-responses" variant="gradient" icon={FileCheck2} tooltip={t('tips.nav.formResponses')}>
            {t('admin.nav.formResponses')}
          </ButtonLink>
          <ButtonLink to="/admin/enrollments" variant="secondary" icon={Users} tooltip={t('tips.nav.enrollments')}>
            {t('admin.nav.enrollments')}
          </ButtonLink>
          {isAdmin && (
            <>
              <ButtonLink to="/admin/courses/new" variant="secondary" icon={Plus} tooltip={t('tips.courses.new')}>
                {t('admin.quick.newCourse')}
              </ButtonLink>
              <ButtonLink to="/admin/reports" variant="secondary" icon={BadgeDollarSign} tooltip={t('tips.nav.reports')}>
                {t('admin.nav.reports')}
              </ButtonLink>
              <ButtonLink to="/admin/settings" variant="secondary" icon={Settings} tooltip={t('tips.dashboard.setupPayments')}>
                {t('admin.quick.setupPayments')}
              </ButtonLink>
            </>
          )}
        </div>
      </Card>
    </>
  )
}
