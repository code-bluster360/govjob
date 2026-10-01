import { useQuery } from '@tanstack/react-query'
import { BookOpen, CircleAlert, FolderTree, GraduationCap, Plus, Settings, Wallet } from 'lucide-react'
import { listCategories, listCourses, listPaymentMethods, listTeachers } from '../../api/admin.js'
import { ButtonLink } from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Skeleton } from '../../components/ui/states.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { formatNumber } from '../../lib/format.js'
import { queryKeys } from '../../lib/queryKeys.js'

function StatCard({ icon: Icon, label, value, loading }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2 text-sm text-fg-2">
        <Icon className="size-5 text-primary-400" aria-hidden="true" />
        {label}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-9 w-16" />
      ) : (
        <p className="mt-1 font-display text-3xl font-bold tabular-nums">{formatNumber(value ?? 0, { latin: true })}</p>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const courses = useQuery({ queryKey: queryKeys.admin.courses({}), queryFn: () => listCourses({}) })
  const categories = useQuery({ queryKey: queryKeys.admin.categories, queryFn: listCategories })
  const teachers = useQuery({ queryKey: queryKeys.admin.teachers, queryFn: listTeachers })
  const methods = useQuery({ queryKey: queryKeys.admin.paymentMethods, queryFn: listPaymentMethods })

  const categoryCount = categories.data?.reduce((sum, category) => sum + 1 + category.children.length, 0)
  const usableMethods = methods.data?.filter((method) => method.is_usable).length

  return (
    <>
      <PageHeader title={t('admin.welcome', { name: user.name })} description={t('admin.welcomeHint')} />

      {methods.isSuccess && usableMethods === 0 && (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4">
          <CircleAlert className="size-6 shrink-0 text-warning" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-fg">{t('admin.quick.noActiveMethod')}</p>
          <ButtonLink to="/admin/settings" variant="secondary" size="sm" icon={Wallet}>
            {t('admin.quick.setupPayments')}
          </ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={BookOpen} label={t('admin.stats.courses')} value={courses.data?.meta.total} loading={courses.isPending} />
        <StatCard icon={FolderTree} label={t('admin.stats.categories')} value={categoryCount} loading={categories.isPending} />
        <StatCard icon={GraduationCap} label={t('admin.stats.teachers')} value={teachers.data?.length} loading={teachers.isPending} />
        <StatCard icon={Wallet} label={t('admin.stats.paymentMethods')} value={usableMethods} loading={methods.isPending} />
      </div>

      <Card title={t('admin.quick.title')} className="mt-6">
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/admin/courses/new" variant="gradient" icon={Plus}>
            {t('admin.quick.newCourse')}
          </ButtonLink>
          <ButtonLink to="/admin/settings" variant="secondary" icon={Settings}>
            {t('admin.quick.setupPayments')}
          </ButtonLink>
        </div>
      </Card>
    </>
  )
}
