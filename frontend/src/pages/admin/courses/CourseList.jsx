import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, BookOpen, Pencil, Plus, Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { archiveCourse, listCourses } from '../../../api/admin.js'
import Badge from '../../../components/ui/Badge.jsx'
import Button, { ButtonLink } from '../../../components/ui/Button.jsx'
import { Input, Select } from '../../../components/ui/inputs.jsx'
import Tooltip from '../../../components/ui/Tooltip.jsx'
import PageHeader from '../../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../../components/ui/states.jsx'
import { t } from '../../../lang/bn.js'
import { errorMessage } from '../../../lib/errors.js'
import { formatMoney, formatNumber } from '../../../lib/format.js'
import { queryKeys } from '../../../lib/queryKeys.js'

const STATUS_TONES = { draft: 'muted', published: 'info', archived: 'muted' }

export default function CourseList() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 1)
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const filters = { page, q, status }

  const queryClient = useQueryClient()
  const courses = useQuery({
    queryKey: queryKeys.admin.courses(filters),
    queryFn: () => listCourses({ page, q: q || undefined, status: status || undefined }),
    placeholderData: keepPreviousData,
  })

  const archive = useMutation({
    mutationFn: (course) => archiveCourse(course.id),
    onSuccess: () => {
      toast.success(t('courses.archived'))
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  function update(changes) {
    const nextParams = new URLSearchParams(params)
    Object.entries({ page: 1, ...changes }).forEach(([key, value]) => {
      if (value === '' || value === 1 || value === undefined) nextParams.delete(key)
      else nextParams.set(key, String(value))
    })
    setParams(nextParams)
  }

  const filtered = Boolean(q || status)
  const meta = courses.data?.meta

  return (
    <>
      <PageHeader
        title={t('courses.title')}
        actions={
          <ButtonLink to="/admin/courses/new" variant="gradient" icon={Plus} tooltip={t('tips.courses.new')}>
            {t('courses.new')}
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <form
          role="search"
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            update({ q: new FormData(event.currentTarget).get('q').trim() })
          }}
        >
          <Input
            name="q"
            type="search"
            defaultValue={q}
            aria-label={t('courses.searchPlaceholder')}
            placeholder={t('courses.searchPlaceholder')}
            className="min-w-0"
          />
          <Button type="submit" variant="secondary" iconOnly icon={Search} aria-label={t('common.search')} tooltip={t('tips.courses.search')} />
        </form>
        <Tooltip content={t('tips.courses.statusFilter')} className="w-full sm:w-48">
          <Select aria-label={t('courses.columns.status')} value={status} onChange={(event) => update({ status: event.target.value })}>
            <option value="">{t('courses.allStatuses')}</option>
            {['published', 'draft'].map((value) => (
              <option key={value} value={value}>
                {t(`courses.status.${value}`)}
              </option>
            ))}
          </Select>
        </Tooltip>
      </div>

      {courses.isPending ? (
        <SkeletonList rows={5} />
      ) : courses.isError ? (
        <ErrorState onRetry={courses.refetch} />
      ) : courses.data.data.length === 0 ? (
        <EmptyState icon={BookOpen} title={filtered ? t('courses.emptyFiltered') : t('courses.empty')}>
          {!filtered && (
            <ButtonLink to="/admin/courses/new" variant="secondary" size="sm" icon={Plus}>
              {t('courses.new')}
            </ButtonLink>
          )}
        </EmptyState>
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-surface-2 text-sm whitespace-nowrap text-fg-2">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.banner')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.course')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.formNo')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.price')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.status')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('courses.columns.enrolled')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{t('courses.columns.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {courses.data.data.map((course) => (
                  <tr key={course.id} className="transition-colors hover:bg-surface-2">
                    <td className="px-4 py-3">
                      {course.card_url ? (
                        <img src={course.card_url} alt="" className="aspect-video w-24 rounded-lg object-cover" loading="lazy" />
                      ) : (
                        <div className="aspect-video w-24 rounded-lg bg-surface-3" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="line-clamp-2 font-medium">{course.title}</p>
                      <p className="text-sm text-fg-muted">
                        {course.category?.name}
                        {course.sub_category && ` › ${course.sub_category.name}`}
                      </p>
                    </td>
                    <td lang="en" className="px-4 py-3 tabular-nums text-fg-2">
                      #{course.payment_form?.form_no}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      {course.effective_price === 0 ? (
                        <Badge tone="accent">{t('courses.free')}</Badge>
                      ) : (
                        formatMoney(course.effective_price, { latin: true })
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONES[course.status]}>{t(`courses.status.${course.status}`)}</Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-fg-2">{formatNumber(course.enrollments_count, { latin: true })}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <ButtonLink to={`/admin/course-materials/${course.id}`} variant="secondary" size="sm" icon={BookOpen}>Materials</ButtonLink>
                        <ButtonLink
                          to={`/admin/courses/${course.id}/edit`}
                          variant="ghost"
                          size="sm"
                          icon={Pencil}
                          aria-label={`${t('common.edit')}: ${course.title}`}
                          tooltip={t('tips.courses.edit')}
                        >
                          {t('common.edit')}
                        </ButtonLink>
                        <Button
                          variant="ghost"
                          size="sm"
                          iconOnly
                          icon={Archive}
                          aria-label={`${t('courses.archive')}: ${course.title}`}
                          tooltip={t('tips.courses.archive')}
                          disabled={archive.isPending}
                          onClick={() => window.confirm(t('courses.archiveConfirm', { title: course.title })) && archive.mutate(course)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.last_page > 1 && (
            <nav className="mt-4 flex items-center justify-between gap-3" aria-label={t('common.pageOf', { page: meta.current_page, last: meta.last_page })}>
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                {t('common.previous')}
              </Button>
              <span className="text-sm text-fg-2 tabular-nums">
                {t('common.pageOf', { page: meta.current_page, last: meta.last_page })}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= meta.last_page} onClick={() => update({ page: page + 1 })}>
                {t('common.next')}
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
