import { Calendar, Check, Copy, ExternalLink, GraduationCap, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchMyCourses } from '../../api/student.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { t } from '../../lang/bn.js'
import { formatDate } from '../../lib/format.js'

export default function MyCoursesPage() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  useEffect(() => {
    fetchMyCourses()
      .then(setCourses)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }, [])

  async function handleCopyFbLink(id, url) {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(id)
      toast.success(t('student.groupLinkCopied'))
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      toast.error('লিংক কপি করা যায়নি')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-fg md:text-3xl">{t('student.myCoursesTitle')}</h1>
          <p className="mt-1 text-fg-muted">{t('student.myCoursesSubtitle')}</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/my-payments"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-fg hover:border-line-strong hover:bg-surface-2"
          >
            {t('student.myPaymentsTitle')}
          </Link>
        </div>
      </div>

      {loading && <SkeletonList rows={4} rowClassName="h-32" />}

      {error && <ErrorState message={error} onRetry={() => window.location.reload()} />}

      {!loading && !error && courses.length === 0 && (
        <EmptyState icon={GraduationCap} title={t('student.noCourses')}>
          <Link
            to="/courses"
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 font-medium text-surface transition hover:bg-primary-400"
          >
            {t('student.browseCourses')}
          </Link>
        </EmptyState>
      )}

      {!loading && !error && courses.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((item) => {
            const course = item.course
            const isCopied = copiedId === item.id

            return (
              <Card key={item.id} className="flex flex-col overflow-hidden">
                {course.banner_url ? (
                  <img
                    src={course.banner_url}
                    alt={course.title}
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center bg-surface-2 text-fg-muted">
                    <GraduationCap className="size-12" />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5">
                  {course.category && (
                    <div className="mb-2">
                      <Badge variant="neutral">{course.category.name}</Badge>
                    </div>
                  )}

                  <h3 className="text-lg font-bold text-fg hover:text-primary-400">
                    <Link to={`/courses/${course.slug}`}>{course.title}</Link>
                  </h3>

                  <div className="mt-3 space-y-1.5 text-xs text-fg-muted">
                    {course.class_starts_at && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-accent-400" />
                        <span>ক্লাস শুরু: {formatDate(course.class_starts_at)}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Users className="size-3.5 text-primary-400" />
                      <span>{t('student.enrolledAt', { date: formatDate(item.enrolled_at) })}</span>
                    </div>
                  </div>

                  <Link to={`/my-courses/${course.id}/materials`} className="mt-5 flex min-h-11 items-center justify-center rounded-xl bg-primary-500 px-4 py-3 font-semibold text-ink hover:bg-primary-400">কোর্স ম্যাটেরিয়ালস</Link>
                  {/* Facebook Group Action Box */}
                  <div className="mt-5 border-t border-line pt-4">
                    {course.facebook_group_url ? (
                      <div className="space-y-2">
                        <a
                          href={course.facebook_group_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary-500"
                        >
                          <ExternalLink className="size-4" />
                          <span>{t('student.joinGroup')}</span>
                        </a>

                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-full text-xs text-fg-muted"
                          onClick={() => handleCopyFbLink(item.id, course.facebook_group_url)}
                        >
                          {isCopied ? <Check className="size-3.5 text-primary-400" /> : <Copy className="size-3.5" />}
                          <span>{isCopied ? t('student.groupLinkCopied') : t('student.copyGroupLink')}</span>
                        </Button>
                      </div>
                    ) : (
                      <p className="text-center text-xs text-fg-muted">
                        ফেসবুক গ্রুপ লিংক শীঘ্রই যুক্ত করা হবে।
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
