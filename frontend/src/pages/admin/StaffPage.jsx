import { Ban, Edit, Plus, Shield, UserCheck, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createStaff, listStaff, toggleStaffStatus, updateStaff } from '../../api/admin.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Field from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { t } from '../../lang/bn.js'
import { formatDate } from '../../lib/format.js'

export default function StaffPage() {
  const [staffList, setStaffList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  function loadStaff() {
    setLoading(true)
    setError(null)
    listStaff()
      .then((res) => setStaffList(res.data ?? []))
      .catch(() => setError(t('errors.loadFailed')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadStaff()
  }, [])

  function openCreate() {
    setEditingStaff(null)
    setName('')
    setMobile('')
    setPassword('')
    setErrors({})
    setModalOpen(true)
  }

  function openEdit(staff) {
    setEditingStaff(staff)
    setName(staff.name)
    setMobile(staff.mobile)
    setPassword('')
    setErrors({})
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors({})

    const errs = {}
    if (!name.trim()) errs.name = t('validation.required')
    if (!mobile.trim()) errs.mobile = t('validation.required')
    if (!editingStaff && (!password || password.length < 8)) {
      errs.password = 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন'
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setSaving(true)
    try {
      if (editingStaff) {
        const payload = { name: name.trim(), mobile: mobile.trim() }
        if (password) payload.password = password
        await updateStaff(editingStaff.id, payload)
        toast.success('স্টাফের তথ্য হালনাগাদ হয়েছে!')
      } else {
        await createStaff({
          name: name.trim(),
          mobile: mobile.trim(),
          password,
        })
        toast.success('নতুন স্টাফ সফলভাবে তৈরি হয়েছে!')
      }
      setModalOpen(false)
      loadStaff()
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

  async function handleToggleStatus(id) {
    try {
      const res = await toggleStaffStatus(id)
      toast.success(res.message)
      loadStaff()
    } catch {
      toast.error(t('errors.generic'))
    }
  }

  return (
    <>
      <PageHeader
        title={t('adminStaff.title')}
        description={t('adminStaff.subtitle')}
        action={
          <Button variant="gradient" onClick={openCreate} icon={Plus}>
            {t('adminStaff.newStaff')}
          </Button>
        }
      />

      {loading && <SkeletonList rows={4} rowClassName="h-16" />}
      {error && <ErrorState message={error} onRetry={loadStaff} />}

      {!loading && !error && staffList.length === 0 && (
        <EmptyState icon={Users} title="কোনো স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।">
          <Button variant="primary" onClick={openCreate} className="mt-3">
            {t('adminStaff.newStaff')}
          </Button>
        </EmptyState>
      )}

      {!loading && !error && staffList.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm text-fg">
            <thead className="border-b border-line bg-surface-2 text-xs uppercase text-fg-muted">
              <tr>
                <th className="px-4 py-3">{t('adminStaff.thName')}</th>
                <th className="px-4 py-3">{t('adminStaff.thMobile')}</th>
                <th className="px-4 py-3">{t('adminStaff.thStatus')}</th>
                <th className="px-4 py-3">{t('adminStaff.thLastLogin')}</th>
                <th className="px-4 py-3 text-right">{t('adminStaff.thActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {staffList.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-semibold text-fg">
                    <div className="flex items-center gap-2">
                      <Shield className="size-4 text-secondary-400" />
                      <span>{row.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-muted">{row.mobile}</td>
                  <td className="px-4 py-3">
                    <Badge variant={row.status === 'active' ? 'success' : 'danger'}>
                      {row.status === 'active' ? 'সক্রিয়' : 'ব্লকড'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-fg-muted">
                    {row.last_login_at ? formatDate(row.last_login_at) : 'লগইন করেননি'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(row)}
                        icon={Edit}
                        title="সম্পাদনা"
                      />
                      <Button
                        size="sm"
                        variant={row.status === 'active' ? 'danger' : 'secondary'}
                        onClick={() => handleToggleStatus(row.id)}
                        icon={row.status === 'active' ? Ban : UserCheck}
                        title={row.status === 'active' ? 'ব্লক করুন' : 'সক্রিয় করুন'}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Create / Edit Staff Modal */}
      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingStaff ? t('adminStaff.editModalTitle') : t('adminStaff.createModalTitle')}
          size="sm"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field id="staffName" label={t('adminStaff.thName')} error={errors.name} required>
              <Input
                id="staffName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="স্টাফের নাম"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>

            <Field id="staffMobile" label={t('adminStaff.thMobile')} error={errors.mobile} required>
              <Input
                id="staffMobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="017XXXXXXXX"
                aria-invalid={Boolean(errors.mobile)}
              />
            </Field>

            <Field
              id="staffPassword"
              label="পাসওয়ার্ড"
              hint={editingStaff ? 'পরিবর্তন না করতে চাইলে খালি রাখুন' : 'কমপক্ষে ৮ অক্ষর'}
              error={errors.password}
              required={!editingStaff}
            >
              <Input
                id="staffPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('adminStaff.passwordPlaceholder')}
                aria-invalid={Boolean(errors.password)}
              />
            </Field>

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
