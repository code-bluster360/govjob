import { BadgeDollarSign, Download, FileSpreadsheet, Search, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadEnrollmentReportCsv, getEnrollmentReport, listCourses } from '../../api/admin.js'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input, Select } from '../../components/ui/inputs.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { InfoTip } from '../../components/ui/Tooltip.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatNumber, formatTaka } from '../../lib/format.js'

export default function ReportsPage() {
  const [courses, setCourses] = useState([])
  const [courseFilter, setCourseFilter] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    listCourses({ per_page: 100 })
      .then((res) => setCourses(res.data ?? []))
      .catch(() => {})
  }, [])

  function loadReport() {
    setLoading(true)
    setError(null)

    const params = {}
    if (courseFilter) params.course_id = courseFilter
    if (from) params.from = from
    if (to) params.to = to

    getEnrollmentReport(params)
      .then(setReportData)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadReport()
  }, [courseFilter])

  function handleFilterSubmit(e) {
    e.preventDefault()
    loadReport()
  }

  async function handleDownloadCsv() {
    setDownloading(true)
    try {
      const params = {}
      if (courseFilter) params.course_id = courseFilter
      if (from) params.from = from
      if (to) params.to = to

      await downloadEnrollmentReportCsv(params)
      toast.success(t('adminReports.downloaded'))
    } catch {
      toast.error(t('adminReports.downloadFailed'))
    } finally {
      setDownloading(false)
    }
  }

  const rows = reportData?.report?.data ?? []
  const totalAmount = reportData?.total_amount ?? 0
  const totalCount = reportData?.total_count ?? 0

  return (
    <>
      <PageHeader
        title={t('adminReports.title')}
        description={t('adminReports.subtitle')}
        actions={
          <Button
            variant="gradient"
            onClick={handleDownloadCsv}
            disabled={downloading || totalCount === 0}
            icon={Download}
            tooltip={t('tips.reports.exportCsv')}
          >
            {downloading ? t('common.loading') : t('adminReports.exportCsv')}
          </Button>
        }
      />

      {/* Date & Course Filter Bar */}
      <Card className="mb-6 p-4">
        <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-end gap-4">
          <Field id="report-from" label={t('adminReports.dateFrom')} tip={t('tips.reports.dateFrom')} className="w-44">
            <Input id="report-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>

          <Field id="report-to" label={t('adminReports.dateTo')} tip={t('tips.reports.dateTo')} className="w-44">
            <Input id="report-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>

          <Field id="report-course" label={t('adminReports.filterCourse')} tip={t('tips.reports.course')} className="w-52">
            <Select id="report-course" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">{t('adminReports.allCourses')}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </Select>
          </Field>

          <Button type="submit" variant="secondary" icon={Search} tooltip={t('tips.reports.applyFilter')}>
            {t('adminReports.applyFilter')}
          </Button>
        </form>
      </Card>

      {/* Aggregates Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <BadgeDollarSign className="size-5 text-accent-400" />
            <span>{t('adminReports.totalRevenue')}</span>
            <InfoTip text={t('tips.reports.totalRevenue')} />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-accent-400">
            {formatTaka(totalAmount)}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <Users className="size-5 text-primary-400" />
            <span>{t('adminReports.totalEnrollments')}</span>
            <InfoTip text={t('tips.reports.totalEnrollments')} />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-fg">
            {formatNumber(totalCount)}
          </div>
        </div>
      </div>

      {loading && <SkeletonList rows={6} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadReport} />}

      {!loading && !error && rows.length === 0 && (
        <EmptyState icon={FileSpreadsheet} title={t('adminReports.empty')} />
      )}

      {!loading && !error && rows.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminReports.thId')}</th>
                <th className="px-4 py-3">{t('adminReports.thDate')}</th>
                <th className="px-4 py-3">{t('adminReports.thStudent')}</th>
                <th className="px-4 py-3">{t('adminReports.thMobile')}</th>
                <th className="px-4 py-3">{t('adminReports.thCourse')}</th>
                <th className="px-4 py-3">{t('adminReports.thSource')}</th>
                <th className="px-4 py-3">{t('adminReports.thPaid')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">#{row.id}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-fg-muted">
                    {formatDate(row.enrolled_at, { withTime: true })}
                  </td>
                  <td className="px-4 py-3 font-semibold text-fg">{row.user?.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">{row.user?.mobile}</td>
                  <td className="px-4 py-3 font-medium text-fg">{row.course?.title}</td>
                  <td className="px-4 py-3 text-xs text-fg-muted">{t(`adminEnrollments.sources.${row.source}`)}</td>
                  <td className="px-4 py-3 font-bold text-accent-400">{formatTaka(row.paid_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  )
}
