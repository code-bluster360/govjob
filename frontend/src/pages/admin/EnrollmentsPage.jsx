import { CheckSquare, ExternalLink, Search, Square, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { listCourses, listEnrollments, updateFbJoined } from '../../api/admin.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { Input, Select } from '../../components/ui/inputs.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatTaka } from '../../lib/format.js'

export default function EnrollmentsPage() {
  const [courseFilter, setCourseFilter] = useState('')
  const [fbFilter, setFbFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [courses, setCourses] = useState([])
  const [enrollmentsData, setEnrollmentsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    listCourses({ per_page: 100 })
      .then((res) => setCourses(res.data ?? []))
      .catch(() => {})
  }, [])

  function loadList() {
    setLoading(true)
    setError(null)

    const params = { page }
    if (courseFilter) params.course_id = courseFilter
    if (fbFilter !== '') params.fb_joined = fbFilter
    if (searchQuery.trim()) params.q = searchQuery.trim()

    listEnrollments(params)
      .then(setEnrollmentsData)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadList()
  }, [courseFilter, fbFilter, page])

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
    loadList()
  }

  async function handleToggleFb(id, currentStatus) {
    const nextStatus = !currentStatus
    // Optimistic update
    setEnrollmentsData((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        data: prev.data.map((item) => (item.id === id ? { ...item, fb_joined: nextStatus } : item)),
      }
    })

    try {
      await updateFbJoined(id, nextStatus)
      toast.success(t('adminEnrollments.toggleFbJoined'))
    } catch {
      // Revert on error
      setEnrollmentsData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          data: prev.data.map((item) => (item.id === id ? { ...item, fb_joined: currentStatus } : item)),
        }
      })
      toast.error(t('errors.generic'))
    }
  }

  const items = enrollmentsData?.data ?? []
  const meta = enrollmentsData?.meta ?? {}

  return (
    <>
      <PageHeader
        title={t('adminEnrollments.title')}
        description={t('adminEnrollments.subtitle')}
      />

      {/* Filter and Search Bar */}
      <Card className="mb-6 p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
          <div className="min-w-60 flex-1">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('adminEnrollments.searchPlaceholder')}
            />
          </div>

          <div className="w-48">
            <Select value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1) }}>
              <option value="">সকল কোর্স</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </Select>
          </div>

          <div className="w-44">
            <Select value={fbFilter} onChange={(e) => { setFbFilter(e.target.value); setPage(1) }}>
              <option value="">{t('adminEnrollments.allFb')}</option>
              <option value="true">{t('adminEnrollments.fbJoinedOnly')}</option>
              <option value="false">{t('adminEnrollments.fbPendingOnly')}</option>
            </Select>
          </div>

          <Button type="submit" variant="secondary" icon={Search}>
            {t('common.search')}
          </Button>
        </form>
      </Card>

      {loading && <SkeletonList rows={6} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadList} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon={Users} title="কোনো ভর্তি তথ্য পাওয়া যায়নি।" />
      )}

      {!loading && !error && items.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminEnrollments.thEnrolledAt')}</th>
                <th className="px-4 py-3">{t('adminEnrollments.thStudent')}</th>
                <th className="px-4 py-3">{t('adminEnrollments.thFbProfile')}</th>
                <th className="px-4 py-3">{t('adminEnrollments.thCourse')}</th>
                <th className="px-4 py-3">{t('adminEnrollments.thSource')}</th>
                <th className="px-4 py-3">{t('adminEnrollments.thPaidAmount')}</th>
                <th className="px-4 py-3 text-center">{t('adminEnrollments.thFbJoined')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-fg-muted">
                    {formatDate(row.enrolled_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-fg">{row.user?.name}</div>
                    <div className="font-mono text-xs text-fg-muted">{row.user?.mobile}</div>
                  </td>
                  <td className="px-4 py-3">
                    {row.user?.facebook_url ? (
                      <a
                        href={row.user.facebook_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-secondary-400 hover:underline"
                      >
                        <ExternalLink className="size-3" />
                        <span>ফেসবুক আইডি</span>
                      </a>
                    ) : (
                      <span className="text-xs text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-fg">
                    {row.course?.title}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <Badge variant={row.source === 'free' ? 'neutral' : row.source === 'manual' ? 'warning' : 'success'}>
                      {row.source}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-bold text-primary-400">
                    {formatTaka(row.paid_amount)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleFb(row.id, row.fb_joined)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        row.fb_joined
                          ? 'bg-primary-500/20 text-primary-300 hover:bg-primary-500/30'
                          : 'bg-warning/20 text-warning hover:bg-warning/30'
                      }`}
                    >
                      {row.fb_joined ? (
                        <>
                          <CheckSquare className="size-4 text-primary-400" />
                          <span>{t('adminEnrollments.joined')}</span>
                        </>
                      ) : (
                        <>
                          <Square className="size-4 text-warning" />
                          <span>{t('adminEnrollments.notJoined')}</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-fg-muted">
              <span>{t('common.pageOf', { page: meta.current_page, last: meta.last_page })}</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t('common.previous')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </>
  )
}
