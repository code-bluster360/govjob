import { Calendar, User as UserIcon } from 'lucide-react'
import { Link } from 'react-router'
import Avatar from '../ui/Avatar.jsx'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import { t } from '../../lang/bn.js'
import { formatDate, formatMoney } from '../../lib/format.js'

/**
 * Public course card with 16:9 banner, pricing, discount, and enrollment state (theme.md §5.5).
 */
export default function CourseCard({ course }) {
  if (!course) return null

  const isEnrolled = Boolean(course.viewer?.is_enrolled || course.is_enrolled)
  const isFree = Number(course.price) === 0
  const effectivePrice = course.pricing?.effective_price ?? (course.offer_price ?? course.price)
  const basePrice = course.pricing?.base_price ?? course.price
  const hasDiscount = !isFree && effectivePrice < basePrice

  // Calculate discount percentage if applicable
  const discountPercent = hasDiscount ? Math.round(((basePrice - effectivePrice) / basePrice) * 100) : 0

  const primaryTeacher = course.teachers?.[0]
  const bannerSrc = course.banner_urls?.card ?? course.banner_url

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-line-strong hover:shadow-card">
      <Link to={`/courses/${course.slug}`} className="absolute inset-0 z-10" aria-label={course.title}>
        <span className="sr-only">{course.title}</span>
      </Link>

      {/* 16:9 Aspect Ratio Banner */}
      <div className="relative aspect-video w-full overflow-hidden bg-surface-2">
        {bannerSrc ? (
          <img
            src={bannerSrc}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-fg-muted">
            <span className="font-display font-medium text-lg">GovJob</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
          {course.category?.name && (
            <Badge tone="info" className="shadow-sm">
              {course.category.name}
            </Badge>
          )}

          {hasDiscount && (
            <Badge tone="accent" className="font-bold shadow-sm">
              {discountPercent}% ছাড়
            </Badge>
          )}

          {isFree && (
            <Badge tone="accent" className="font-bold shadow-sm">
              {t('courses.free')}
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 font-display text-lg font-bold text-fg group-hover:text-primary-400 transition-colors">
          {course.title}
        </h3>

        {/* Teachers */}
        <div className="mt-3 flex items-center gap-2">
          {primaryTeacher ? (
            <>
              <Avatar name={primaryTeacher.name} src={primaryTeacher.photo_url} size="size-7" />
              <span className="truncate text-sm text-fg-2 font-medium">
                {primaryTeacher.name}
              </span>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-sm text-fg-muted">
              <UserIcon className="size-4" aria-hidden="true" />
              <span>{t('courseDetail.mentorDesignation')}</span>
            </div>
          )}
        </div>

        {/* Class Start Date */}
        {course.class_starts_at && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-fg-muted">
            <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('courseDetail.classStarts')}: {formatDate(course.class_starts_at)}</span>
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-3">
            {isEnrolled ? (
              <Badge tone="success" className="py-1 px-3">
                ✓ {t('catalog.enrolledBadge')}
              </Badge>
            ) : isFree ? (
              <span className="font-bold text-lg text-accent-400">{t('courses.free')}</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-lg text-primary-400">
                  {formatMoney(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-fg-muted line-through">
                    {formatMoney(basePrice)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-3">
            <Button variant="secondary" size="sm" className="w-full pointer-events-none group-hover:border-primary-500/50">
              {t('catalog.viewDetails')} →
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
