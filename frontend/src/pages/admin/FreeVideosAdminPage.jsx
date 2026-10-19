import { Edit, ExternalLink, Plus, Trash2, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  createFreeVideo,
  deleteFreeVideo,
  listAdminFreeVideos,
  updateFreeVideo,
} from '../../api/admin.js'
import { fetchCategories } from '../../api/public.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { t } from '../../lang/bn.js'

export default function FreeVideosAdminPage() {
  const [categories, setCategories] = useState([])
  const [videosData, setVideosData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVideo, setEditingVideo] = useState(null)
  const [title, setTitle] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [isPublished, setIsPublished] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    // Public endpoint: staff can't read /admin/categories
    fetchCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  function loadList() {
    setLoading(true)
    setError(null)
    listAdminFreeVideos({ page })
      .then(setVideosData)
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadList()
  }, [page])

  function openCreate() {
    setEditingVideo(null)
    setTitle('')
    setYoutubeUrl('')
    setCategoryId('')
    setDescription('')
    setSortOrder('0')
    setIsPublished(true)
    setErrors({})
    setModalOpen(true)
  }

  function openEdit(v) {
    setEditingVideo(v)
    setTitle(v.title)
    setYoutubeUrl(`https://www.youtube.com/watch?v=${v.youtube_id}`)
    setCategoryId(v.category_id ? String(v.category_id) : '')
    setDescription(v.description ?? '')
    setSortOrder(String(v.sort_order ?? 0))
    setIsPublished(Boolean(v.is_published))
    setErrors({})
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors({})

    const errs = {}
    if (!title.trim()) errs.title = t('validation.required')
    if (!youtubeUrl.trim()) errs.youtube_url = t('validation.required')

    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setSaving(true)
    const payload = {
      title: title.trim(),
      youtube_url: youtubeUrl.trim(),
      category_id: categoryId ? Number(categoryId) : null,
      description: description.trim() || null,
      sort_order: Number(sortOrder || 0),
      is_published: isPublished,
    }

    try {
      if (editingVideo) {
        await updateFreeVideo(editingVideo.id, payload)
        toast.success(t('adminFreeVideos.updated'))
      } else {
        await createFreeVideo(payload)
        toast.success(t('adminFreeVideos.created'))
      }
      setModalOpen(false)
      loadList()
    } catch (err) {
      const resp = err.response?.data
      if (resp?.errors) {
        const mapped = {}
        for (const [key, msgs] of Object.entries(resp.errors)) {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs
        }
        setErrors(mapped)
      }
      toast.error(resp?.message ?? t('errors.generic'))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(t('common.confirmDelete'))) return

    try {
      await deleteFreeVideo(id)
      toast.success(t('adminFreeVideos.deleted'))
      loadList()
    } catch {
      toast.error(t('errors.generic'))
    }
  }

  const items = videosData?.data ?? []
  const meta = videosData?.meta ?? {}

  return (
    <>
      <PageHeader
        title={t('adminFreeVideos.title')}
        description={t('adminFreeVideos.subtitle')}
        actions={
          <Button variant="gradient" onClick={openCreate} icon={Plus} tooltip={t('tips.freeVideos.new')}>
            {t('adminFreeVideos.newVideo')}
          </Button>
        }
      />

      {loading && <SkeletonList rows={5} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadList} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon={Video} title={t('adminFreeVideos.empty')}>
          <Button variant="primary" onClick={openCreate} className="mt-3">
            {t('adminFreeVideos.newVideo')}
          </Button>
        </EmptyState>
      )}

      {!loading && !error && items.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminFreeVideos.thTitle')}</th>
                <th className="px-4 py-3">{t('adminFreeVideos.thCategory')}</th>
                <th className="px-4 py-3">{t('adminFreeVideos.thYoutubeId')}</th>
                <th className="px-4 py-3 text-center">{t('adminFreeVideos.thSortOrder')}</th>
                <th className="px-4 py-3">{t('adminFreeVideos.thPublished')}</th>
                <th className="px-4 py-3 text-right">{t('adminFreeVideos.thActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-semibold text-fg">
                    <div className="flex items-center gap-3">
                      <img
                        src={`https://i.ytimg.com/vi/${row.youtube_id}/default.jpg`}
                        alt={row.title}
                        className="h-10 w-16 rounded object-cover"
                      />
                      <span>{row.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {row.category ? (
                      <Badge>{row.category.name}</Badge>
                    ) : (
                      <span className="text-xs text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">
                    <a
                      href={`https://youtu.be/${row.youtube_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary-400 hover:underline"
                    >
                      <span>{row.youtube_id}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-xs">
                    {row.sort_order}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={row.is_published ? 'success' : 'muted'}>
                      {row.is_published ? t('adminFreeVideos.published') : t('adminFreeVideos.unpublished')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(row)}
                        icon={Edit}
                        iconOnly
                        aria-label={`${t('common.edit')}: ${row.title}`}
                        tooltip={t('tips.freeVideos.edit')}
                      />
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDelete(row.id)}
                        icon={Trash2}
                        iconOnly
                        aria-label={`${t('common.delete')}: ${row.title}`}
                        tooltip={t('tips.freeVideos.delete')}
                      />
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

      {/* Create / Edit Free Video Modal */}
      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingVideo ? t('adminFreeVideos.editTitle') : t('adminFreeVideos.createTitle')}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field id="vidTitle" label={t('adminFreeVideos.titleLabel')} tip={t('tips.freeVideos.title')} error={errors.title} required>
              <Input
                id="vidTitle"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('adminFreeVideos.titlePlaceholder')}
                aria-invalid={Boolean(errors.title)}
              />
            </Field>

            <Field
              id="vidUrl"
              label={t('adminFreeVideos.youtubeUrlLabel')}
              tip={t('tips.freeVideos.youtubeUrl')}
              hint={t('adminFreeVideos.youtubeUrlHint')}
              error={errors.youtube_url}
              required
            >
              <Input
                id="vidUrl"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                aria-invalid={Boolean(errors.youtube_url)}
              />
            </Field>

            <Field id="vidCategory" label={t('adminFreeVideos.categoryLabel')} tip={t('tips.freeVideos.category')}>
              <Select
                id="vidCategory"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">{t('adminFreeVideos.noCategory')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>

            <Field id="vidDesc" label={t('adminFreeVideos.descriptionLabel')} tip={t('tips.freeVideos.description')}>
              <Textarea
                id="vidDesc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('adminFreeVideos.descriptionPlaceholder')}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="vidSort" label={t('adminFreeVideos.sortOrderLabel')} tip={t('tips.freeVideos.sortOrder')}>
                <Input
                  id="vidSort"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </Field>

              <div className="flex items-center pt-6">
                <Checkbox
                  id="vidPublished"
                  label={t('adminFreeVideos.isPublishedLabel')}
                  tip={t('tips.freeVideos.published')}
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? t('common.saving') : t('common.save')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
