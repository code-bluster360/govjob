import { useQuery } from '@tanstack/react-query'
import { Filter, Search, X } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { fetchCategories, fetchCourses } from '../../api/public.js'
import CourseCard from '../../components/course/CourseCard.jsx'
import Button from '../../components/ui/Button.jsx'
import { Input } from '../../components/ui/inputs.jsx'
import { t } from '../../lang/bn.js'
import { formatNumber } from '../../lib/format.js'

export default function CourseCatalog() {
  const [searchParams, setSearchParams] = useSearchParams()

  const currentCategory = searchParams.get('category') || ''
  const currentSub = searchParams.get('sub') || ''
  const currentQuery = searchParams.get('q') || ''
  const isFreeOnly = searchParams.get('free') === '1'
  const currentPage = Number(searchParams.get('page')) || 1

  const [searchInput, setSearchInput] = useState(currentQuery)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  })

  const { data: coursesData, isLoading } = useQuery({
    queryKey: [
      'courses',
      {
        category: currentCategory,
        sub: currentSub,
        q: currentQuery,
        free: isFreeOnly ? 1 : undefined,
        page: currentPage,
      },
    ],
    queryFn: () =>
      fetchCourses({
        category: currentCategory || undefined,
        sub: currentSub || undefined,
        q: currentQuery || undefined,
        free: isFreeOnly ? 1 : undefined,
        page: currentPage,
      }),
  })

  const courses = coursesData?.data ?? []
  const meta = coursesData?.meta ?? {}

  const activeParent = categories.find((c) => c.slug === currentCategory)
  const subCategories = activeParent?.children ?? []

  const updateFilters = (updates) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '') {
        next.delete(key)
      } else {
        next.set(key, String(val))
      }
    })
    // Reset to page 1 on filter changes unless page itself is changed
    if (!('page' in updates)) {
      next.delete('page')
    }
    setSearchParams(next)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateFilters({ q: searchInput.trim() })
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearchParams({})
  }

  const hasActiveFilters = Boolean(currentCategory || currentSub || currentQuery || isFreeOnly)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-line pb-6">
        <h1 className="font-display text-2xl font-bold text-fg sm:text-3xl">
          {t('catalog.title')}
        </h1>
        <p className="mt-1 text-sm text-fg-muted">{t('catalog.subtitle')}</p>

        {/* Search & Main Filter Controls */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Input
              type="search"
              placeholder={t('catalog.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 pr-10"
            />
            <Search className="absolute left-3.5 top-3 size-4 text-fg-muted" aria-hidden="true" />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  updateFilters({ q: '' })
                }}
                className="absolute right-3 top-3 text-fg-muted hover:text-fg"
                aria-label="খোঁজ মুছুন"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isFreeOnly ? 'primary' : 'secondary'}
              size="md"
              onClick={() => updateFilters({ free: isFreeOnly ? '' : '1' })}
            >
              {t('catalog.freeOnly')}
            </Button>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={clearFilters}
                className="text-xs text-danger"
              >
                ফিল্টার মুছুন
              </Button>
            )}
          </div>
        </div>

        {/* Categories Bar */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => updateFilters({ category: '', sub: '' })}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              !currentCategory
                ? 'bg-primary-500 text-ink'
                : 'border border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg'
            }`}
          >
            {t('catalog.allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilters({ category: cat.slug, sub: '' })}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                currentCategory === cat.slug
                  ? 'bg-primary-500 text-ink'
                  : 'border border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Subcategories (if current parent category has children) */}
        {subCategories.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs text-fg-muted">
            <span className="shrink-0 font-medium">উপ-বিভাগ:</span>
            <button
              type="button"
              onClick={() => updateFilters({ sub: '' })}
              className={`shrink-0 rounded-md px-2.5 py-1 font-medium transition-colors ${
                !currentSub
                  ? 'bg-secondary-900 text-secondary-300 font-semibold'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              সকল
            </button>
            {subCategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => updateFilters({ sub: sub.slug })}
                className={`shrink-0 rounded-md px-2.5 py-1 font-medium transition-colors ${
                  currentSub === sub.slug
                    ? 'bg-secondary-900 text-secondary-300 font-semibold'
                    : 'text-fg-2 hover:text-fg'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between text-xs text-fg-muted">
        <span>
          {meta.total !== undefined ? t('catalog.totalFound', { count: formatNumber(meta.total) }) : ''}
        </span>
      </div>

      {/* Courses Grid */}
      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-84 rounded-2xl border border-line bg-surface animate-pulse" />
          ))}
        </div>
      ) : courses.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          {/* Pagination */}
          {meta.last_page > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => updateFilters({ page: currentPage - 1 })}
              >
                {t('common.previous')}
              </Button>
              <span className="px-3 text-xs text-fg-muted">
                {t('common.pageOf', { page: formatNumber(currentPage), last: formatNumber(meta.last_page) })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= meta.last_page}
                onClick={() => updateFilters({ page: currentPage + 1 })}
              >
                {t('common.next')}
              </Button>
            </nav>
          )}
        </>
      ) : (
        <div className="mt-12 rounded-2xl border border-line bg-surface p-12 text-center">
          <Filter className="mx-auto size-10 stroke-1 text-fg-muted/60" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-fg">{t('catalog.empty')}</h3>
          <p className="mt-1 text-sm text-fg-muted">{t('catalog.emptyHint')}</p>
          {hasActiveFilters && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                সব ফিল্টার মুছুন
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
