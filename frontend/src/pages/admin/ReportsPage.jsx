import { BadgeDollarSign, Download, FileSpreadsheet, Search, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadEnrollmentReportCsv, getEnrollmentReport, listCourses } from '../../api/admin.js'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { Input, Select } from '../../components/ui/inputs.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatTaka } from '../../lib/format.js'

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
      toast.success('CSV রিপোর্ট সফলভাবে ডাউনলোড হয়েছে!')
    } catch {
      toast.error('ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
    } finally {
      setDownloading(false)
    }
  }

  const rows = reportData?.data?.data ?? []
  const totalAmount = reportData?.total_amount ?? 0
  const totalCount = reportData?.total_count ?? 0

  return (
    <>
      <PageHeader
        title={t('adminReports.title')}
        description={t('adminReports.subtitle')}
        action={
          <Button
            variant="gradient"
            onClick={handleDownloadCsv}
            disabled={downloading || totalCount === 0}
            icon={Download}
          >
            {downloading ? t('common.loading') : t('adminReports.exportCsv')}
          </Button>
        }
      />

      {/* Date & Course Filter Bar */}
      <Card className="mb-6 p-4">
        <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <label className="mb-1 block text-xs font-medium text-fg-muted">{t('adminReports.dateFrom')}</label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div className="w-44">
            <label className="mb-1 block text-xs font-medium text-fg-muted">{t('adminReports.dateTo')}</label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <div className="w-52">
            <label className="mb-1 block text-xs font-medium text-fg-muted">{t('adminReports.filterCourse')}</label>
            <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">{t('adminReports.allCourses')}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </Select>
          </div>

          <Button type="submit" variant="secondary" icon={Search}>
            ফিল্টার করুন
          </Button>
        </form>
      </Card>

      {/* Aggregates Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <BadgeDollarSign className="size-5 text-accent-400" />
            <span>{t('adminReports.totalRevenue')}</span>
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-accent-400">
            {formatTaka(totalAmount)}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <Users className="size-5 text-primary-400" />
            <span>{t('adminReports.totalEnrollments')}</span>
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-fg">
            {totalCount} জন
          </div>
        </div>
      </div>

      {loading && <SkeletonList rows={6} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadReport} />}

      {!loading && !error && rows.length === 0 && (
        <EmptyState icon={FileSpreadsheet} title="নির্বাচিত সময়সীমার মধ্যে কোনো ভর্তি পাওয়া যায়নি।" />
      )}

      {!loading && !error && rows.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">আইডি</th>
                <th className="px-4 py-3">তারিখ ও সময়</th>
                <th className="px-4 py-3">শিক্ষার্থী</th>
                <th className="px-4 py-3">মোবাইল</th>
                <th className="px-4 py-3">কোর্স</th>
                <th className="px-4 py-3">মাধ্যম</th>
                <th className="px-4 py-3">পরিশোধিত টাকা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">#{row.id}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-fg-muted">
                    {formatDate(row.enrolled_at)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-fg">{row.user?.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">{row.user?.mobile}</td>
                  <td className="px-4 py-3 font-medium text-fg">{row.course?.title}</td>
                  <td className="px-4 py-3 text-xs capitalize text-fg-muted">{row.source}</td>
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
