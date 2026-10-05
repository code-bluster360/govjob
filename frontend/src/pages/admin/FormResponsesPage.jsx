import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileCheck2,
  History,
  Image as ImageIcon,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  approveFormResponse,
  correctAmount,
  fetchScreenshotBlob,
  getFormResponse,
  getReviewEvents,
  listCourses,
  listFormResponses,
  listPaymentForms,
  rejectFormResponse,
  unapproveFormResponse,
} from '../../api/admin.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input, Select } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Tooltip, { InfoTip } from '../../components/ui/Tooltip.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatTaka } from '../../lib/format.js'

export default function FormResponsesPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  // Query and filters
  const [statusFilter, setStatusFilter] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [formNoFilter, setFormNoFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  // Data
  const [responsesData, setResponsesData] = useState(null)
  const [courses, setCourses] = useState([])
  const [paymentForms, setPaymentForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Selected item modal
  const [selectedId, setSelectedId] = useState(null)
  const [detailData, setDetailData] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [reviewEvents, setReviewEvents] = useState([])
  const [screenshotUrl, setScreenshotUrl] = useState(null)
  const [loadingScreenshot, setLoadingScreenshot] = useState(false)

  // Correct amount modal
  const [correctingAmount, setCorrectingAmount] = useState(false)
  const [newAmount, setNewAmount] = useState('')
  const [correctReason, setCorrectReason] = useState('')
  const [savingCorrection, setSavingCorrection] = useState(false)

  // Reject prompt modal
  const [rejecting, setRejecting] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [savingReject, setSavingReject] = useState(false)

  // Action in flight
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      listCourses({ per_page: 100 }),
      listPaymentForms(),
    ])
      .then(([cRes, pfRes]) => {
        setCourses(cRes.data ?? [])
        setPaymentForms(pfRes.data ?? [])
      })
      .catch(() => {})
  }, [])

  function loadList() {
    setLoading(true)
    setError(null)
    const params = { page }
    if (statusFilter) params.status = statusFilter
    if (courseFilter) params.course_id = courseFilter
    if (formNoFilter) params.form_no = formNoFilter
    if (searchQuery.trim()) params.q = searchQuery.trim()

    listFormResponses(params)
      .then(setResponsesData)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadList()
  }, [statusFilter, courseFilter, formNoFilter, page])

  function handleSearchSubmit(e) {
    e.preventDefault()
    setPage(1)
    loadList()
  }

  // Open detail modal
  async function openDetail(id) {
    setSelectedId(id)
    setDetailData(null)
    setReviewEvents([])
    setScreenshotUrl(null)
    setLoadingDetail(true)

    try {
      const [res, events] = await Promise.all([
        getFormResponse(id),
        getReviewEvents(id),
      ])
      setDetailData(res.data)
      setReviewEvents(events.data ?? [])
    } catch {
      toast.error(t('errors.loadFailed'))
    } finally {
      setLoadingDetail(false)
    }
  }

  // Load screenshot
  async function handleLoadScreenshot() {
    if (!selectedId || screenshotUrl) return
    setLoadingScreenshot(true)
    try {
      const url = await fetchScreenshotBlob(selectedId)
      setScreenshotUrl(url)
    } catch {
      toast.error(t('adminPayments.screenshotFailed'))
    } finally {
      setLoadingScreenshot(false)
    }
  }

  // Approve
  async function handleApprove() {
    if (!selectedId) return
    setActionLoading(true)
    try {
      await approveFormResponse(selectedId)
      toast.success(t('adminPayments.approved'))
      await openDetail(selectedId)
      loadList()
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setActionLoading(false)
    }
  }

  // Reject
  async function handleRejectSubmit(e) {
    e.preventDefault()
    if (!rejectReason.trim()) {
      toast.error(t('validation.required'))
      return
    }

    setSavingReject(true)
    try {
      await rejectFormResponse(selectedId, { reason: rejectReason.trim() })
      toast.success(t('adminPayments.rejected'))
      setRejecting(false)
      setRejectReason('')
      await openDetail(selectedId)
      loadList()
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setSavingReject(false)
    }
  }

  // Unapprove (admin only)
  async function handleUnapprove() {
    if (!selectedId) return
    if (!window.confirm(t('adminPayments.unapproveConfirm'))) {
      return
    }

    setActionLoading(true)
    try {
      await unapproveFormResponse(selectedId)
      toast.success(t('adminPayments.unapproved'))
      await openDetail(selectedId)
      loadList()
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setActionLoading(false)
    }
  }

  // Correct Amount
  async function handleCorrectAmountSubmit(e) {
    e.preventDefault()
    if (!newAmount || Number(newAmount) <= 0 || !correctReason.trim()) {
      toast.error(t('adminPayments.correctAmountInvalid'))
      return
    }

    setSavingCorrection(true)
    try {
      await correctAmount(selectedId, {
        amount: Number(newAmount),
        reason: correctReason.trim(),
      })
      toast.success(t('adminPayments.amountCorrected'))
      setCorrectingAmount(false)
      setNewAmount('')
      setCorrectReason('')
      await openDetail(selectedId)
      loadList()
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setSavingCorrection(false)
    }
  }

  function getStatusBadge(status) {
    switch (status) {
      case 'approved':
        return <Badge tone="success">{t('adminPayments.statuses.approved')}</Badge>
      case 'rejected':
        return <Badge tone="danger">{t('adminPayments.statuses.rejected')}</Badge>
      default:
        return <Badge tone="warning">{t('adminPayments.statuses.pending')}</Badge>
    }
  }

  const items = responsesData?.data ?? []
  const meta = responsesData?.meta ?? {}

  return (
    <>
      <PageHeader
        title={t('adminPayments.title')}
        description={t('adminPayments.subtitle')}
      />

      {/* Filter and Search Bar */}
      <Card className="mb-6 p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <Tooltip content={t('tips.payments.search')} className="min-w-60 flex-1">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('adminPayments.searchPlaceholder')}
              aria-label={t('adminPayments.searchPlaceholder')}
            />
          </Tooltip>

          {/* Status Filter */}
          <Tooltip content={t('tips.payments.status')} className="w-40">
            <Select aria-label={t('adminPayments.filterStatus')} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">{t('adminPayments.filterAll')}</option>
              <option value="pending">{t('adminPayments.statuses.pending')}</option>
              <option value="approved">{t('adminPayments.statuses.approved')}</option>
              <option value="rejected">{t('adminPayments.statuses.rejected')}</option>
            </Select>
          </Tooltip>

          {/* Course Filter */}
          <Tooltip content={t('tips.payments.course')} className="w-48">
            <Select aria-label={t('adminPayments.filterCourse')} value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1) }}>
              <option value="">{t('adminPayments.allCourses')}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </Select>
          </Tooltip>

          {/* Form No Filter */}
          {paymentForms.length > 0 && (
            <Tooltip content={t('tips.payments.form')} className="w-40">
              <Select aria-label={t('adminPayments.filterForm')} value={formNoFilter} onChange={(e) => { setFormNoFilter(e.target.value); setPage(1) }}>
                <option value="">{t('adminPayments.allForms')}</option>
                {paymentForms.map((pf) => (
                  <option key={pf.id} value={pf.id}>{t('adminPayments.formNo', { no: pf.form_no })}</option>
                ))}
              </Select>
            </Tooltip>
          )}

          <Button type="submit" variant="secondary" icon={Search} tooltip={t('tips.payments.searchButton')}>
            {t('common.search')}
          </Button>
        </form>
      </Card>

      {/* Main Table */}
      {loading && <SkeletonList rows={6} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadList} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon={FileCheck2} title={t('adminPayments.empty')} />
      )}

      {!loading && !error && items.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminPayments.thDate')}</th>
                <th className="px-4 py-3">{t('adminPayments.thStudent')}</th>
                <th className="px-4 py-3">{t('adminPayments.thCourse')}</th>
                <th className="px-4 py-3">{t('adminPayments.thMethod')}</th>
                <th className="px-4 py-3">{t('adminPayments.thAmount')}</th>
                <th className="px-4 py-3">{t('adminPayments.thStatus')}</th>
                <th className="px-4 py-3 text-right">{t('adminPayments.thActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-fg-muted">
                    {formatDate(row.created_at, { withTime: true })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-fg">{row.user?.name ?? row.name}</div>
                    <div className="text-xs text-fg-muted font-mono">{row.user?.mobile}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-fg line-clamp-1">{row.course?.title}</div>
                    <div className="text-xs text-fg-muted">{t('adminPayments.formNo', { no: row.payment_form_id })}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-fg">{row.payment_method?.name ?? '—'}</div>
                    <div className="font-mono text-xs text-primary-400 font-bold">{row.transaction_id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-fg">{formatTaka(row.amount)}</div>
                    {row.expected_amount && row.amount !== row.expected_amount && (
                      <Tooltip content={t('tips.payments.amountMismatch')}>
                      <div className="text-xs text-warning" tabIndex={0}>
                        {t('adminPayments.expectedShort', { amount: formatTaka(row.expected_amount) })}
                      </div>
                      </Tooltip>
                    )}
                  </td>
                  <td className="px-4 py-3">{getStatusBadge(row.status)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openDetail(row.id)}
                      icon={Eye}
                      tooltip={t('tips.payments.viewDetails')}
                    >
                      <span>{t('adminPayments.viewDetails')}</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination Controls */}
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

      {/* Review Detail Modal */}
      {selectedId && (
        <Modal
          open={Boolean(selectedId)}
          onClose={() => { setSelectedId(null); setDetailData(null) }}
          title={t('adminPayments.reviewModalTitle', { id: selectedId })}
          size="lg"
        >
          {loadingDetail && <SkeletonList rows={4} />}

          {detailData && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface-2 p-4">
                  <h4 className="text-xs font-semibold uppercase text-fg-muted">{t('adminPayments.studentInfo')}</h4>
                  <div className="mt-2 space-y-1 text-sm">
                    <div className="font-bold text-fg">{detailData.user?.name ?? detailData.name}</div>
                    <div className="font-mono text-fg-muted">{detailData.user?.mobile}</div>
                    {detailData.user?.facebook_url && (
                      <a
                        href={detailData.user.facebook_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-secondary-400 hover:underline"
                      >
                        <ExternalLink className="size-3" />
                        <span>{t('adminPayments.facebookProfile')}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-surface-2 p-4">
                  <h4 className="text-xs font-semibold uppercase text-fg-muted">{t('adminPayments.paymentInfo')}</h4>
                  <div className="mt-2 space-y-1 text-sm">
                    <div>
                      <span className="text-fg-muted">{t('adminPayments.courseLabel')} </span>
                      <span className="font-semibold text-fg">{detailData.course?.title}</span>
                    </div>
                    <div>
                      <span className="text-fg-muted">{t('adminPayments.methodLabel')} </span>
                      <span className="font-medium text-fg">{detailData.payment_method?.name}</span>
                    </div>
                    <div>
                      <span className="text-fg-muted">{t('adminPayments.senderLabel')} </span>
                      <span className="font-mono font-medium text-fg">{detailData.sender_number}</span>
                    </div>
                    <div>
                      <span className="text-fg-muted">{t('adminPayments.trxLabel')} </span>
                      <span className="font-mono font-bold text-primary-400">{detailData.transaction_id}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Amount and Status Card */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-xs text-fg-muted">
                    {t('adminPayments.declaredAmount', { amount: formatTaka(detailData.amount) })}
                    <InfoTip text={t('tips.payments.declaredAmount')} />
                  </div>
                  <div className="text-2xl font-bold text-primary-400">{formatTaka(detailData.amount)}</div>
                  {detailData.expected_amount && (
                    <div className="text-xs text-fg-muted">
                      {t('adminPayments.expectedAmount', { amount: formatTaka(detailData.expected_amount) })}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div>{getStatusBadge(detailData.status)}</div>
                  {detailData.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setNewAmount(String(detailData.amount))
                        setCorrectReason('')
                        setCorrectingAmount(true)
                      }}
                      tooltip={t('tips.payments.correctAmount')}
                    >
                      {t('adminPayments.correctAmountBtn')}
                    </Button>
                  )}
                </div>
              </div>

              {/* Private Screenshot Preview Area */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 font-semibold text-fg">
                  <ImageIcon className="size-4 text-accent-400" />
                  {t('adminPayments.screenshotModalTitle')}
                </h4>

                {!screenshotUrl ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleLoadScreenshot}
                    disabled={loadingScreenshot}
                    tooltip={t('tips.payments.screenshot')}
                  >
                    {loadingScreenshot ? t('common.loading') : t('adminPayments.viewScreenshot')}
                  </Button>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-line bg-black/40">
                    <img
                      src={screenshotUrl}
                      alt={t('adminPayments.screenshotModalTitle')}
                      className="max-h-96 w-full object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Review History / Audit Trail */}
              {reviewEvents.length > 0 && (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <h4 className="mb-3 flex items-center gap-2 font-semibold text-fg">
                    <History className="size-4 text-secondary-400" />
                    {t('adminPayments.auditTrail')}
                  </h4>
                  <div className="space-y-2">
                    {reviewEvents.map((evt) => (
                      <div key={evt.id} className="rounded-lg border border-line/60 bg-surface-2 p-3 text-xs">
                        <div className="flex items-center justify-between text-fg-muted">
                          <span className="font-semibold text-fg">
                            {t('adminPayments.actor', { name: evt.actor?.name ?? t('adminPayments.system'), role: evt.actor?.role ?? '' })}
                          </span>
                          <span>{formatDate(evt.created_at, { withTime: true })}</span>
                        </div>
                        <div className="mt-1 font-medium text-fg">{t('adminPayments.actionLabel', { action: t(`adminPayments.actions.${evt.action}`) })}</div>
                        {evt.reason && <div className="mt-0.5 text-fg-muted">{t('adminPayments.reasonLabel', { reason: evt.reason })}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
                {detailData.status === 'pending' && (
                  <>
                    <Button
                      variant="danger"
                      onClick={() => setRejecting(true)}
                      disabled={actionLoading}
                      icon={XCircle}
                      tooltip={t('tips.payments.reject')}
                    >
                      <span>{t('adminPayments.rejectBtn')}</span>
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleApprove}
                      disabled={actionLoading}
                      icon={CheckCircle2}
                      tooltip={t('tips.payments.approve')}
                    >
                      <span>{t('adminPayments.approveBtn')}</span>
                    </Button>
                  </>
                )}

                {detailData.status === 'approved' && isAdmin && (
                  <Button
                    variant="danger"
                    onClick={handleUnapprove}
                    disabled={actionLoading}
                    icon={RotateCcw}
                    tooltip={t('tips.payments.unapprove')}
                  >
                    <span>{t('adminPayments.unapproveBtn')}</span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Correct Amount Submodal */}
      {correctingAmount && (
        <Modal
          open={correctingAmount}
          onClose={() => setCorrectingAmount(false)}
          title={t('adminPayments.correctAmountTitle')}
          size="sm"
        >
          <form onSubmit={handleCorrectAmountSubmit} className="space-y-4">
            <Field id="corrAmount" label={t('adminPayments.correctedAmount')} tip={t('tips.payments.correctedAmount')} required>
              <Input
                id="corrAmount"
                type="number"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                required
              />
            </Field>

            <Field id="corrReason" label={t('adminPayments.correctAmountReason')} tip={t('tips.payments.correctReason')} required>
              <Input
                id="corrReason"
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder={t('adminPayments.correctAmountReasonPlaceholder')}
                required
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setCorrectingAmount(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={savingCorrection}>
                {savingCorrection ? t('common.saving') : t('common.save')}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reject Reason Submodal */}
      {rejecting && (
        <Modal
          open={rejecting}
          onClose={() => setRejecting(false)}
          title={t('adminPayments.rejectBtn')}
          size="sm"
        >
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <Field id="rejReason" label={t('adminPayments.rejectReasonPrompt')} tip={t('tips.payments.rejectReason')} required>
              <Input
                id="rejReason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('adminPayments.rejectReasonPlaceholder')}
                required
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setRejecting(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" variant="danger" disabled={savingReject}>
                {savingReject ? t('common.saving') : t('adminPayments.rejectBtn')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
