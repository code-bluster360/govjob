import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { createCategory, deleteCategory, listCategories, updateCategory } from '../../api/admin.js'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Field, { describedBy } from '../../components/ui/Field.jsx'
import { Checkbox, Input, Select } from '../../components/ui/inputs.jsx'
import Modal from '../../components/ui/Modal.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { t } from '../../lang/bn.js'
import { applyServerErrors, errorMessage } from '../../lib/errors.js'
import { formatNumber } from '../../lib/format.js'
import { queryKeys } from '../../lib/queryKeys.js'

// Built on use, not at import: t() returns English only once the /admin URL is active.
const makeSchema = () => z.object({
  name: z.string().trim().min(1, t('validation.required')).max(100, t('validation.maxLength', { max: 100 })),
  slug: z.string().trim().regex(/^[a-z0-9-]*$/, t('validation.slug')),
  parent_id: z.string(),
  sort_order: z.string().regex(/^\d+$/, t('validation.integer')),
  is_active: z.boolean(),
})

export default function Categories() {
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: queryKeys.admin.categories, queryFn: listCategories })
  // { category } to edit, or { parentId } to create (parentId '' = top level)
  const [editing, setEditing] = useState(null)

  const remove = useMutation({
    mutationFn: (category) => deleteCategory(category.id),
    onSuccess: () => {
      toast.success(t('categories.deleted'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const confirmDelete = (category) => window.confirm(t('categories.deleteConfirm', { name: category.name })) && remove.mutate(category)

  return (
    <>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.hiddenHint')}
        actions={
          <Button variant="gradient" icon={Plus} tooltip={t('tips.categories.new')} onClick={() => setEditing({ parentId: '' })}>
            {t('categories.new')}
          </Button>
        }
      />

      {categories.isPending ? (
        <SkeletonList rows={4} />
      ) : categories.isError ? (
        <ErrorState onRetry={categories.refetch} />
      ) : categories.data.length === 0 ? (
        <EmptyState icon={FolderTree} title={t('categories.empty')} />
      ) : (
        <ul className="space-y-3">
          {categories.data.map((category) => (
            <li key={category.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
              <CategoryRow category={category} onEdit={() => setEditing({ category })} onDelete={() => confirmDelete(category)}>
                <Button variant="ghost" size="sm" icon={Plus} tooltip={t('tips.categories.newSub')} onClick={() => setEditing({ parentId: String(category.id) })}>
                  {t('categories.newSub')}
                </Button>
              </CategoryRow>
              {category.children.length > 0 && (
                <ul className="mt-3 space-y-2 border-l-2 border-line pl-4">
                  {category.children.map((child) => (
                    <li key={child.id}>
                      <CategoryRow category={child} onEdit={() => setEditing({ category: child })} onDelete={() => confirmDelete(child)} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.category ? t('categories.editTitle') : t('categories.createTitle')}
      >
        {editing && <CategoryForm editing={editing} categories={categories.data ?? []} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}

function CategoryRow({ category, onEdit, onDelete, children }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {category.name}
          {!category.is_active && <Badge className="ml-2">{t('common.inactive')}</Badge>}
        </p>
        <p className="text-sm text-fg-muted">
          <span lang="en">/{category.slug}</span>
          {category.courses_count !== undefined && (
            <> · {t('categories.courseCount', { count: formatNumber(category.courses_count, { latin: true }) })}</>
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-1">
        {children}
        <Button variant="ghost" size="sm" icon={Pencil} aria-label={`${t('common.edit')}: ${category.name}`} tooltip={t('tips.categories.edit')} onClick={onEdit}>
          {t('common.edit')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon={Trash2}
          aria-label={`${t('common.delete')}: ${category.name}`}
          tooltip={t('tips.categories.delete')}
          onClick={onDelete}
        />
      </div>
    </div>
  )
}

function CategoryForm({ editing, categories, onDone }) {
  const queryClient = useQueryClient()
  const { category } = editing
  const hasChildren = category?.children?.length > 0
  const parentOptions = categories.filter((option) => option.id !== category?.id)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(makeSchema()),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      parent_id: category ? String(category.parent_id ?? '') : editing.parentId,
      sort_order: String(category?.sort_order ?? 0),
      is_active: category?.is_active ?? true,
    },
  })

  const save = useMutation({
    mutationFn: (values) => {
      const payload = {
        name: values.name.trim(),
        slug: values.slug.trim() || null,
        parent_id: values.parent_id ? Number(values.parent_id) : null,
        sort_order: Number(values.sort_order),
        is_active: values.is_active,
      }
      return category ? updateCategory(category.id, payload) : createCategory(payload)
    },
    onSuccess: () => {
      toast.success(category ? t('categories.updated') : t('categories.created'))
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories })
      onDone()
    },
    onError: (error) => {
      if (!applyServerErrors(error, setError)) toast.error(errorMessage(error))
    },
  })

  return (
    <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <Field id="category-name" label={t('categories.name')} tip={t('tips.categories.name')} required error={errors.name?.message}>
        <Input autoFocus {...register('name')} {...describedBy('category-name', { error: errors.name })} />
      </Field>
      <Field id="category-parent" label={t('categories.parent')} tip={t('tips.categories.parent')} error={errors.parent_id?.message}>
        <Select disabled={hasChildren} {...register('parent_id')} {...describedBy('category-parent', { error: errors.parent_id })}>
          <option value="">{t('categories.noParent')}</option>
          {parentOptions.map((option) => (
            <option key={option.id} value={String(option.id)}>
              {option.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field id="category-slug" label={t('common.slug')} tip={t('tips.common.slug')} hint={t('common.slugHint')} error={errors.slug?.message}>
          <Input lang="en" {...register('slug')} {...describedBy('category-slug', { error: errors.slug, hint: true })} />
        </Field>
        <Field id="category-order" label={t('common.sortOrder')} tip={t('tips.common.sortOrder')} error={errors.sort_order?.message}>
          <Input type="number" min="0" inputMode="numeric" {...register('sort_order')} {...describedBy('category-order', { error: errors.sort_order })} />
        </Field>
      </div>
      <Checkbox id="category-active" label={t('common.active')} tip={t('tips.categories.active')} {...register('is_active')} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}
