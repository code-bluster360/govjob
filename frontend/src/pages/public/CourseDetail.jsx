import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Download,
  ExternalLink,
  Lock,
  Share2,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchCourse } from '../../api/public.js'
import { enrollFree } from '../../api/student.js'
import { FEATURE_ICON_COMPONENTS } from '../../components/course/featureIcons.js'
import Avatar from '../../components/ui/Avatar.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button, { ButtonLink } from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { toast } from '../../components/ui/Toaster.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { t } from '../../lang/bn.js'
import { CTA_STATES, getCourseCtaState } from '../../lib/courseState.js'
import { formatDate, formatMoney } from '../../lib/format.js'

export default function CourseDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const [copiedToast, setCopiedToast] = useState(false)
  const [enrollingFree, setEnrollingFree] = useState(false)

  const { data: course, isLoading, isError, refetch } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => fetchCourse(slug),
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="aspect-video w-full rounded-2xl bg-surface animate-pulse border border-line" />
            <div className="h-8 w-3/4 rounded-lg bg-surface animate-pulse" />
            <div className="h-24 w-full rounded-lg bg-surface animate-pulse" />
          </div>
          <div className="h-96 rounded-2xl bg-surface animate-pulse border border-line" />
        </div>
      </div>
    )
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-fg">{t('errors.notFound')}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t('errors.notFoundHint')}</p>
        <Link to="/courses" className="mt-6 inline-block">
          <Button variant="primary" size="md">
            {t('nav.allCourses')}
          </Button>
        </Link>
      </div>
    )
  }

  const ctaState = getCourseCtaState(course, user)
  const effectivePrice = course.pricing?.effective_price ?? (course.offer_price ?? course.price)
  const basePrice = course.pricing?.base_price ?? course.price
  const isFree = Number(course.price) === 0
  const hasDiscount = !isFree && effectivePrice < basePrice
  const bannerSrc = course.banner_urls?.detail ?? course.banner_url

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: course.title, url: window.location.href }).catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href)
      setCopiedToast(true)
      setTimeout(() => setCopiedToast(false), 2000)
    }
  }

  const handleFreeEnroll = async () => {
    setEnrollingFree(true)
    try {
      await enrollFree(slug)
      toast.success('আপনি সফলভাবে ফ্রি কোর্সে ভর্তি হয়েছেন!')
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.message ?? t('errors.generic'))
    } finally {
      setEnrollingFree(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12">
      {/* Breadcrumb (theme.md §5.6) */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-fg-muted">
        <Link to="/" className="hover:text-fg transition-colors">
          {t('courseDetail.breadcrumbHome')}
        </Link>
        <span>›</span>
        <Link to="/courses" className="hover:text-fg transition-colors">
          {t('courseDetail.breadcrumbCourses')}
        </Link>
        {course.category && (
          <>
            <span>›</span>
            <Link
              to={`/courses?category=${course.category.slug}`}
              className="hover:text-fg transition-colors"
            >
              {course.category.name}
            </Link>
          </>
        )}
        <span>›</span>
        <span className="truncate text-fg font-medium max-w-[200px] sm:max-w-xs">{course.title}</span>
      </nav>

      {/* Main Grid: Left Details (2 cols) + Right Sticky Card (1 col) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          {/* Banner */}
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-card">
            {bannerSrc ? (
              <img
                src={bannerSrc}
                alt={course.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-fg-muted font-display text-2xl font-bold">
                GovJob
              </div>
            )}
          </div>

          {/* Title & Header Metadata */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {course.category && (
                  <Badge tone="info" className="py-1 px-3">
                    {course.category.name}
                  </Badge>
                )}
                {course.sub_category && (
                  <Badge tone="muted" className="py-1 px-3">
                    {course.sub_category.name}
                  </Badge>
                )}
                {hasDiscount && (
                  <Badge tone="accent" className="font-bold py-1 px-3">
                    ছাড় চলছে
                  </Badge>
                )}
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-fg-2 hover:border-line-strong hover:text-fg transition-colors"
                aria-label="শেয়ার করুন"
              >
                <Share2 className="size-3.5" aria-hidden="true" />
                <span>{copiedToast ? 'লিংক কপি হয়েছে!' : 'শেয়ার'}</span>
              </button>
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-fg sm:text-3xl lg:text-4xl leading-tight">
              {course.title}
            </h1>

            {course.short_description && (
              <p className="mt-3 text-base text-fg-2 leading-relaxed">
                {course.short_description}
              </p>
            )}

            {/* Key Dates Row */}
            <div className="mt-6 flex flex-wrap gap-3">
              {course.class_starts_at && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs sm:text-sm text-fg-2">
                  <Calendar className="size-4 text-primary-400" aria-hidden="true" />
                  <span>
                    <strong className="text-fg">{t('courseDetail.classStarts')}:</strong>{' '}
                    {formatDate(course.class_starts_at)}
                  </span>
                </div>
              )}
              {course.enrollment_starts_at && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs sm:text-sm text-fg-2">
                  <Clock className="size-4 text-secondary-400" aria-hidden="true" />
                  <span>
                    <strong className="text-fg">{t('courseDetail.enrollmentPeriod')}:</strong>{' '}
                    {formatDate(course.enrollment_starts_at)}
                    {course.enrollment_ends_at ? ` – ${formatDate(course.enrollment_ends_at)}` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Highlights List (theme.md §5.7) */}
          {course.features && course.features.length > 0 && (
            <Card className="p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-fg sm:text-xl">
                <Sparkles className="size-5 text-accent-400" aria-hidden="true" />
                <span>{t('courseDetail.highlights')}</span>
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {course.features.map((feature, index) => {
                  const IconComponent = FEATURE_ICON_COMPONENTS[feature.icon] ?? FEATURE_ICON_COMPONENTS.check
                  return (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3"
                    >
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-950 text-primary-400 border border-primary-900">
                        <IconComponent className="size-4.5 stroke-[2]" aria-hidden="true" />
                      </div>
                      <span className="text-sm font-medium text-fg">{feature.text}</span>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}

          {/* Description */}
          {course.description && (
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-fg sm:text-xl mb-4">
                {t('courseDetail.description')}
              </h2>
              <div
                className="prose-govjob text-fg-2"
                dangerouslySetInnerHTML={{ __html: course.description }}
              />
            </div>
          )}

          {/* Syllabus Download */}
          {course.syllabus_url && (
            <Card className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-fg">{t('courseDetail.syllabus')}</h3>
                <p className="mt-1 text-xs text-fg-muted">
                  কোর্সের বিস্তারিত পাঠ্যসূচি ও ক্লাসের রুটিন ডাউনলোড করুন।
                </p>
              </div>
              <a
                href={course.syllabus_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Button variant="secondary" size="md" icon={Download}>
                  {t('courseDetail.downloadSyllabus')}
                </Button>
              </a>
            </Card>
          )}

          {/* Teachers & Mentors */}
          {course.teachers && course.teachers.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-fg sm:text-xl">
                {t('courseDetail.teachers')}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {course.teachers.map((teacher) => (
                  <Card key={teacher.id} className="p-5 flex items-start gap-4">
                    <Avatar
                      name={teacher.name}
                      src={teacher.photo_url}
                      size="size-14"
                      className="shrink-0 rounded-2xl"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="font-display text-base font-bold text-fg truncate">
                        {teacher.name}
                      </h4>
                      {teacher.designation && (
                        <p className="text-xs font-medium text-primary-400 mt-0.5">
                          {teacher.designation}
                        </p>
                      )}

                      {teacher.qualifications && teacher.qualifications.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {teacher.qualifications.map((q, idx) => (
                            <span
                              key={idx}
                              className="rounded-md border border-line bg-surface-2 px-2 py-0.5 text-xs text-fg-2"
                            >
                              {q}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Purchase Card (Desktop) */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-4">
            <Card className="p-6 shadow-card">
              {/* Price Row */}
              <div className="border-b border-line pb-4">
                <span className="text-xs text-fg-muted block mb-1">
                  {t('courseDetail.courseFee')}
                </span>
                {isFree ? (
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold text-accent-400">
                      {t('courses.free')}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-3xl font-extrabold text-primary-400">
                      {formatMoney(effectivePrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-base text-fg-muted line-through">
                        {formatMoney(basePrice)}
                      </span>
                    )}
                  </div>
                )}

                {hasDiscount && course.offer_expires_at && (
                  <p className="mt-2 text-xs font-semibold text-accent-400 flex items-center gap-1.5">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>অফার শেষের তারিখ: {formatDate(course.offer_expires_at)}</span>
                  </p>
                )}
              </div>

              {/* Reactive CTA State based on courseState.js */}
              <div className="mt-6 space-y-3">
                {ctaState?.type === CTA_STATES.ENROLLED && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-primary-950/80 border border-primary-800/60 p-3.5 text-center">
                      <p className="text-sm font-bold text-primary-300">
                        {t('courseDetail.enrolledBadge')}
                      </p>
                    </div>

                    {ctaState.facebookGroupUrl ? (
                      <a
                        href={ctaState.facebookGroupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <Button
                          variant="facebook"
                          size="lg"
                          className="w-full shadow-glow-blue"
                          icon={ExternalLink}
                        >
                          {t('courseDetail.joinFacebookGroup')}
                        </Button>
                      </a>
                    ) : (
                      <p className="text-xs text-fg-muted text-center">
                        {t('courseDetail.facebookGroupHint')}
                      </p>
                    )}
                  </div>
                )}

                {ctaState?.type === CTA_STATES.STAFF_PREVIEW && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-surface-2 border border-line p-3 text-center">
                      <span className="text-xs font-semibold text-fg-2">
                        {t('courseDetail.previewAdmin')}
                      </span>
                    </div>

                    {ctaState.facebookGroupUrl && (
                      <a
                        href={ctaState.facebookGroupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <Button variant="secondary" size="md" className="w-full" icon={ExternalLink}>
                          {t('courseDetail.joinFacebookGroup')} (Preview)
                        </Button>
                      </a>
                    )}
                  </div>
                )}

                {ctaState?.type === CTA_STATES.PENDING_REVIEW && (
                  <div className="space-y-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-center">
                    <div className="text-sm font-semibold text-warning">আপনার পেমেন্ট আবেদনটি পর্যালোচনাধীন আছে</div>
                    <p className="text-xs text-fg-muted">তথ্য যাচাই ও অনুমোদনের পর আপনি কোর্সের ফেসবুক গ্রুপে যুক্ত হতে পারবেন।</p>
                    <ButtonLink to="/my-payments" variant="secondary" size="sm" className="w-full">
                      আবেদনের অবস্থা দেখুন
                    </ButtonLink>
                  </div>
                )}

                {ctaState?.type === CTA_STATES.PAYMENT_REJECTED && (
                  <div className="space-y-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-center">
                    <div className="text-sm font-semibold text-danger">পূর্ববর্তী পেমেন্ট আবেদনটি প্রত্যাখ্যাত হয়েছে</div>
                    {ctaState.response?.rejection_reason && (
                      <p className="text-xs text-danger/80">কারণ: {ctaState.response.rejection_reason}</p>
                    )}
                    <ButtonLink to={ctaState.checkoutUrl} variant="gradient" size="lg" className="w-full font-bold">
                      আবার পেমেন্ট করুন
                    </ButtonLink>
                  </div>
                )}

                {ctaState?.type === CTA_STATES.NOT_OPEN && (
                  <Button variant="secondary" size="lg" className="w-full" disabled>
                    {t('courseDetail.enrollmentStarts', { date: formatDate(ctaState.startsAt) })}
                  </Button>
                )}

                {ctaState?.type === CTA_STATES.CLOSED && (
                  <Button variant="secondary" size="lg" className="w-full" disabled>
                    {t('courseDetail.enrollmentClosed')}
                  </Button>
                )}

                {ctaState?.type === CTA_STATES.FREE_ENROLL && (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={handleFreeEnroll}
                    disabled={enrollingFree}
                  >
                    {enrollingFree ? t('common.loading') : t('courseDetail.freeEnroll')}
                  </Button>
                )}

                {ctaState?.type === CTA_STATES.GUEST_FREE && (
                  <ButtonLink to={ctaState.nextUrl} variant="gradient" size="lg" className="w-full font-bold">
                    {t('courseDetail.freeEnroll')}
                  </ButtonLink>
                )}

                {ctaState?.type === CTA_STATES.GUEST_BUY && (
                  <ButtonLink
                    to={ctaState.nextUrl}
                    variant="gradient"
                    size="lg"
                    className="w-full font-bold shadow-glow-green"
                  >
                    {t('courseDetail.buyCourse')}
                  </ButtonLink>
                )}

                {ctaState?.type === CTA_STATES.CAN_BUY && (
                  <ButtonLink
                    to={ctaState.checkoutUrl}
                    variant="gradient"
                    size="lg"
                    className="w-full font-bold shadow-glow-green"
                  >
                    {t('courseDetail.buyCourse')}
                  </ButtonLink>
                )}

                <div className="pt-2 text-center text-xs text-fg-muted flex items-center justify-center gap-1.5">
                  <Lock className="size-3.5" aria-hidden="true" />
                  <span>নিরাপদ ম্যানুয়াল পেমেন্ট ভেরিফিকেশন</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Glass Bar (<1024px) */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/90 p-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-4">
          <div>
            <span className="text-xs text-fg-muted block">ফি</span>
            <span className="font-display font-bold text-lg text-primary-400">
              {isFree ? t('courses.free') : formatMoney(effectivePrice)}
            </span>
          </div>

          <div className="flex-1">
            {ctaState?.type === CTA_STATES.ENROLLED ? (
              ctaState.facebookGroupUrl ? (
                <a
                  href={ctaState.facebookGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="facebook" size="md" className="w-full" icon={ExternalLink}>
                    {t('courseDetail.joinFacebookGroup')}
                  </Button>
                </a>
              ) : (
                <Badge tone="success" className="w-full justify-center py-2">
                  ✓ {t('catalog.enrolledBadge')}
                </Badge>
              )
            ) : ctaState?.type === CTA_STATES.GUEST_BUY ? (
              <ButtonLink to={ctaState.nextUrl} variant="gradient" size="md" className="w-full font-bold">
                {t('courseDetail.buyCourse')}
              </ButtonLink>
            ) : ctaState?.type === CTA_STATES.CAN_BUY ? (
              <ButtonLink to={ctaState.checkoutUrl} variant="gradient" size="md" className="w-full font-bold">
                {t('courseDetail.buyCourse')}
              </ButtonLink>
            ) : ctaState?.type === CTA_STATES.FREE_ENROLL ? (
              <Button
                variant="primary"
                size="md"
                className="w-full font-bold"
                onClick={handleFreeEnroll}
                disabled={enrollingFree}
              >
                {enrollingFree ? t('common.loading') : t('courseDetail.freeEnroll')}
              </Button>
            ) : ctaState?.type === CTA_STATES.GUEST_FREE ? (
              <ButtonLink
                to={ctaState.nextUrl}
                variant="primary"
                size="md"
                className="w-full font-bold"
              >
                {t('courseDetail.freeEnroll')}
              </ButtonLink>
            ) : (
              <Button variant="secondary" size="md" className="w-full" disabled>
                {ctaState?.type === CTA_STATES.NOT_OPEN
                  ? t('courseDetail.enrollmentStarts', { date: '' })
                  : t('courseDetail.enrollmentClosed')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
