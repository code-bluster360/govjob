import {
  Ban,
  ExternalLink,
  Eye,
  KeyRound,
  PlusCircle,
  Search,
  UserCheck,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  getStudent,
  listCourses,
  listStudents,
  manualEnrollStudent,
  resetStudentPassword,
  toggleBlockStudent,
} from '../../api/admin.js'
import CourseTransferModal from '../../components/course/CourseTransferModal.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input, Select } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Tooltip from '../../components/ui/Tooltip.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatTaka } from '../../lib/format.js'

export default function StudentsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [transfer, setTransfer] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)

  const [courses, setCourses] = useState([])
  const [studentsData, setStudentsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Student Detail Modal
  const [selectedStudentId, setSelectedStudentId] = useState(null)
  const [studentDetail, setStudentDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  // Password reset modal
  const [resettingId, setResettingId] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  // Manual enroll modal
  const [manualEnrollId, setManualEnrollId] = useState(null)
  const [enrollCourseId, setEnrollCourseId] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [enrollNote, setEnrollNote] = useState('')
  const [savingEnroll, setSavingEnroll] = useState(false)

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
    if (statusFilter) params.status = statusFilter
    if (searchQuery.trim()) params.q = searchQuery.trim()

    listStudents(params)
      .then(setStudentsData)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadList()
  }, [courseFilter, statusFilter, page])

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
    loadList()
  }

  async function openStudentDetail(id) {
    setSelectedStudentId(id)
    setStudentDetail(null)
    setLoadingDetail(true)
    try {
      const res = await getStudent(id)
      setStudentDetail(res.data)
    } catch {
      toast.error(t('errors.loadFailed'))
    } finally {
      setLoadingDetail(false)
    }
  }

  async function handleToggleBlock(id, currentStatus) {
    const isBlocking = currentStatus === 'active'
    if (isBlocking && !window.confirm(t('adminStudents.confirmBlock'))) {
      return
    }

    try {
      const res = await toggleBlockStudent(id)
      toast.success(res.message)
      loadList()
      if (selectedStudentId === id) {
        openStudentDetail(id)
      }
    } catch {
      toast.error(t('errors.generic'))
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault()
    if (!newPassword || newPassword.length < 8) {
      toast.error(t('validation.passwordMin'))
      return
    }

    setSavingPassword(true)
    try {
      await resetStudentPassword(resettingId, newPassword)
      toast.success(t('adminStudents.passwordReset'))
      setResettingId(null)
      setNewPassword('')
    } catch {
      toast.error(t('errors.generic'))
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleManualEnrollSubmit(e) {
    e.preventDefault()
    if (!enrollCourseId) {
      toast.error(t('adminStudents.chooseCourseError'))
      return
    }

    setSavingEnroll(true)
    try {
      await manualEnrollStudent(manualEnrollId, {
        course_id: Number(enrollCourseId),
        paid_amount: Number(paidAmount || 0),
        note: enrollNote.trim() || null,
      })
      toast.success(t('adminStudents.enrolled'))
      setManualEnrollId(null)
      setEnrollCourseId('')
      setPaidAmount('')
      setEnrollNote('')
      loadList()
      if (selectedStudentId === manualEnrollId) {
        openStudentDetail(manualEnrollId)
      }
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setSavingEnroll(false)
    }
  }

  const items = studentsData?.data ?? []
  const meta = studentsData?.meta ?? {}

  return (
    <>
      <PageHeader
        title={t('adminStudents.title')}
        description={t('adminStudents.subtitle')}
      />

      {/* Filter and Search Bar */}
      <Card className="mb-6 p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
          <Tooltip content={t('tips.students.search')} className="min-w-60 flex-1">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('adminStudents.searchPlaceholder')}
              aria-label={t('adminStudents.searchPlaceholder')}
            />
          </Tooltip>

          <Tooltip content={t('tips.students.course')} className="w-48">
            <Select aria-label={t('adminStudents.thEnrollments')} value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1) }}>
              <option value="">{t('adminStudents.allCourses')}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </Select>
          </Tooltip>

          <Tooltip content={t('tips.students.status')} className="w-36">
            <Select aria-label={t('adminStudents.thStatus')} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">{t('adminStudents.allStatuses')}</option>
              <option value="active">{t('common.active')}</option>
              <option value="blocked">{t('common.blocked')}</option>
            </Select>
          </Tooltip>

          <Button type="submit" variant="secondary" icon={Search} tooltip={t('tips.students.searchButton')}>
            {t('common.search')}
          </Button>
        </form>
      </Card>

      {loading && <SkeletonList rows={6} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadList} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon={Users} title={t('adminStudents.empty')} />
      )}

      {!loading && !error && items.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminStudents.thName')}</th>
                <th className="px-4 py-3">{t('adminStudents.thMobile')}</th>
                <th className="px-4 py-3">{t('adminStudents.thPreparations')}</th>
                <th className="px-4 py-3 text-center">{t('adminStudents.thEnrollments')}</th>
                <th className="px-4 py-3">{t('adminStudents.thStatus')}</th>
                <th className="px-4 py-3 text-right">{t('adminStudents.thActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-semibold text-fg">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">
                    {row.mobile}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {row.preparations?.map((prep) => (
                        <span key={prep.id} className="rounded-md bg-surface-2 px-2 py-0.5 text-xs text-fg-muted">
                          {prep.name}
                        </span>
                      ))}
                      {(!row.preparations || row.preparations.length === 0) && (
                        <span className="text-xs text-fg-muted">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-primary-400">
                    {row.enrollments_count ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={row.status === 'active' ? 'success' : 'danger'}>
                      {row.status === 'active' ? t('common.active') : t('common.blocked')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openStudentDetail(row.id)}
                        icon={Eye}
                        tooltip={t('tips.students.details')}
                      >
                        {t('adminStudents.details')}
                      </Button>

                      {isAdmin && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => { setManualEnrollId(row.id); setEnrollCourseId(''); setPaidAmount('') }}
                            icon={PlusCircle}
                            tooltip={t('tips.students.manualEnroll')}
                          >
                            {t('adminStudents.enrollShort')}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => { setResettingId(row.id); setNewPassword('') }}
                            icon={KeyRound}
                            iconOnly
                            aria-label={`${t('adminStudents.resetPasswordBtn')}: ${row.name}`}
                            tooltip={t('tips.students.resetPassword')}
                          />
                          <Button
                            size="sm"
                            variant={row.status === 'active' ? 'danger' : 'secondary'}
                            onClick={() => handleToggleBlock(row.id, row.status)}
                            icon={row.status === 'active' ? Ban : UserCheck}
                            iconOnly
                            aria-label={`${row.status === 'active' ? t('adminStudents.blockBtn') : t('adminStudents.unblockBtn')}: ${row.name}`}
                            tooltip={row.status === 'active' ? t('tips.students.block') : t('tips.students.unblock')}
                          />
                        </>
                      )}
                    </div>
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

      {/* Student Detail Modal */}
      {selectedStudentId && (
        <Modal
          open={Boolean(selectedStudentId)}
          onClose={() => { setSelectedStudentId(null); setStudentDetail(null) }}
          title={t('adminStudents.detailModalTitle', { name: studentDetail?.name ?? '...' })}
          size="lg"
        >
          {loadingDetail && <SkeletonList rows={4} />}

          {studentDetail && (
            <div className="space-y-6">
              {/* Profile summary */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface-2 p-4 text-sm">
                  <div className="font-bold text-fg">{studentDetail.name}</div>
                  <div className="font-mono text-fg-muted">{t('adminStudents.mobileLabel', { mobile: studentDetail.mobile })}</div>
                  <div className="text-fg-muted">{t('adminStudents.ageLabel', { age: studentDetail.age ?? '—' })}</div>
                  {studentDetail.facebook_url && (
                    <a
                      href={studentDetail.facebook_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs text-secondary-400 hover:underline"
                    >
                      <ExternalLink className="size-3" />
                      <span>{t('adminStudents.viewFacebook')}</span>
                    </a>
                  )}
                </div>

                <div className="rounded-xl border border-line bg-surface-2 p-4 text-sm">
                  <div className="text-xs font-semibold uppercase text-fg-muted">{t('adminStudents.preparations')}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {studentDetail.preparations?.map((p) => (
                      <Badge key={p.id}>{p.name}</Badge>
                    ))}
                    {(!studentDetail.preparations || studentDetail.preparations.length === 0) && (
                      <span className="text-xs text-fg-muted">{t('adminStudents.noPreparations')}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Enrolled Courses */}
              <div>
                <h4 className="mb-2 font-semibold text-fg">{t('adminStudents.enrolledCourses', { count: studentDetail.enrollments?.length ?? 0 })}</h4>
                {studentDetail.enrollments?.length === 0 ? (
                  <p className="text-xs text-fg-muted">{t('adminStudents.noEnrollments')}</p>
                ) : (
                  <div className="space-y-2">
                    {studentDetail.enrollments?.map((enr) => (
                      <div key={enr.id} className="flex items-center justify-between rounded-lg border border-line bg-surface p-3 text-xs">
                        <div>
                          <div className="font-semibold text-fg">{enr.course?.title}</div>
                          <div className="text-fg-muted">{t('adminStudents.enrollmentMeta', { date: formatDate(enr.enrolled_at), source: t(`adminEnrollments.sources.${enr.source}`) })}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-primary-400">{formatTaka(enr.paid_amount)}</div>
                          {isAdmin && <Button size="sm" variant="secondary" className="mt-2" onClick={() => { setTransfer({ student: studentDetail, enrollment: enr }); setSelectedStudentId(null) }}>Transfer course</Button>}
                          <div className={enr.fb_joined ? 'text-primary-400' : 'text-warning'}>
                            {enr.fb_joined ? t('adminStudents.fbJoined') : t('adminStudents.fbPending')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {studentDetail.course_transfers?.length > 0 && <section>
                <h4 className="mb-2 font-semibold">Course transfer history</h4>
                {studentDetail.course_transfers.map(item => <div key={item.id} className="mb-2 rounded-xl border border-line p-3 text-sm">
                  <p>{item.from_title} → {item.to_title}</p>
                  <p className="text-fg-muted">Additional received: {formatTaka(item.additional_amount)} · {formatDate(item.created_at, { withTime: true })} · {item.admin_name}</p>
                  {item.note && <p>{item.note}</p>}
                </div>)}
              </section>}
              {/* Payment Submissions */}
              <div>
                <h4 className="mb-2 font-semibold text-fg">{t('adminStudents.paymentRequests', { count: studentDetail.form_responses?.length ?? 0 })}</h4>
                {studentDetail.form_responses?.length === 0 ? (
                  <p className="text-xs text-fg-muted">{t('adminStudents.noPayments')}</p>
                ) : (
                  <div className="space-y-2">
                    {studentDetail.form_responses?.map((res) => (
                      <div key={res.id} className="flex items-center justify-between rounded-lg border border-line bg-surface p-3 text-xs">
                        <div>
                          <div className="font-semibold text-fg">{res.course?.title}</div>
                          <div className="font-mono text-fg-muted">TrxID: {res.transaction_id} ({res.payment_method?.name})</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-fg">{formatTaka(res.amount)}</div>
                          <Badge tone={res.status === 'approved' ? 'success' : res.status === 'rejected' ? 'danger' : 'warning'}>
                            {t(`adminPayments.statuses.${res.status}`)}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}

      {transfer && <CourseTransferModal {...transfer} onClose={() => setTransfer(null)} onSaved={id => { setTransfer(null); toast.success('Student transferred successfully.'); loadList(); openStudentDetail(id) }} />}
      {/* Reset Password Modal */}
      {resettingId && (
        <Modal
          open={Boolean(resettingId)}
          onClose={() => setResettingId(null)}
          title={t('adminStudents.resetModalTitle')}
          size="sm"
        >
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <Field id="resetPwd" label={t('adminStudents.newPasswordLabel')} tip={t('tips.students.newPassword')} hint={t('adminStaff.passwordMinHint')} required>
              <Input
                id="resetPwd"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setResettingId(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? t('common.saving') : t('adminStudents.resetSubmit')}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Manual Enrollment Modal */}
      {manualEnrollId && (
        <Modal
          open={Boolean(manualEnrollId)}
          onClose={() => setManualEnrollId(null)}
          title={t('adminStudents.manualEnrollBtn')}
          size="sm"
        >
          <form onSubmit={handleManualEnrollSubmit} className="space-y-4">
            <Field id="enrollCourse" label={t('adminStudents.manualEnrollCourse')} tip={t('tips.students.enrollCourse')} required>
              <Select
                id="enrollCourse"
                value={enrollCourseId}
                onChange={(e) => {
                  setEnrollCourseId(e.target.value)
                  const c = courses.find((item) => String(item.id) === e.target.value)
                  if (c) setPaidAmount(String(c.offer_price ?? c.price))
                }}
                required
              >
                <option value="">{t('adminStudents.chooseCourse')}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </Select>
            </Field>

            <Field id="enrollAmount" label={t('adminStudents.manualEnrollAmount')} tip={t('tips.students.enrollAmount')} required>
              <Input
                id="enrollAmount"
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                required
              />
            </Field>

            <Field id="enrollNote" label={t('adminStudents.manualEnrollNote')} tip={t('tips.students.enrollNote')}>
              <Input
                id="enrollNote"
                value={enrollNote}
                onChange={(e) => setEnrollNote(e.target.value)}
                placeholder={t('adminStudents.manualEnrollNotePlaceholder')}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setManualEnrollId(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={savingEnroll}>
                {savingEnroll ? t('common.saving') : t('adminStudents.enrollSubmit')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
