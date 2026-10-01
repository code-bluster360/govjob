/**
 * Centralized purchase-card CTA logic (architecture §6.4, theme.md §5.6).
 * Determines the single active state of a course for the current viewer.
 */
export const CTA_STATES = {
  ENROLLED: 'ENROLLED',
  STAFF_PREVIEW: 'STAFF_PREVIEW',
  NOT_OPEN: 'NOT_OPEN',
  CLOSED: 'CLOSED',
  FREE_ENROLL: 'FREE_ENROLL',
  GUEST_FREE: 'GUEST_FREE',
  GUEST_BUY: 'GUEST_BUY',
  CAN_BUY: 'CAN_BUY',
  PENDING_REVIEW: 'PENDING_REVIEW',
  PAYMENT_REJECTED: 'PAYMENT_REJECTED',
}

export function getCourseCtaState(course, user = null, currentDate = new Date()) {
  if (!course) return null

  const isEnrolled = Boolean(course.viewer?.is_enrolled || course.is_enrolled)
  if (isEnrolled) {
    return {
      type: CTA_STATES.ENROLLED,
      facebookGroupUrl: course.facebook_group_url ?? null,
    }
  }

  // Admins and staff preview the course; they cannot buy courses (architecture §7.5)
  if (user && (user.role === 'admin' || user.role === 'staff')) {
    return {
      type: CTA_STATES.STAFF_PREVIEW,
      facebookGroupUrl: course.facebook_group_url ?? null,
    }
  }

  // Phase 3 pending/rejected responses attached to viewer
  if (course.viewer?.response?.status === 'pending') {
    return {
      type: CTA_STATES.PENDING_REVIEW,
      response: course.viewer.response,
    }
  }

  if (course.viewer?.response?.status === 'rejected') {
    return {
      type: CTA_STATES.PAYMENT_REJECTED,
      response: course.viewer.response,
      checkoutUrl: `/courses/${course.slug}/checkout`,
    }
  }

  const now = currentDate instanceof Date ? currentDate.getTime() : new Date(currentDate).getTime()

  // Enrollment window: enrollment_starts_at -> (enrollment_ends_at ?? class_ends_at)
  if (course.enrollment_starts_at) {
    const startsAt = new Date(course.enrollment_starts_at).getTime()
    if (now < startsAt) {
      return {
        type: CTA_STATES.NOT_OPEN,
        startsAt: course.enrollment_starts_at,
      }
    }
  }

  const windowEnd = course.enrollment_ends_at ?? course.class_ends_at
  if (windowEnd) {
    const endsAt = new Date(windowEnd).getTime()
    if (now > endsAt) {
      return {
        type: CTA_STATES.CLOSED,
        endsAt: windowEnd,
      }
    }
  }

  const isFree = Number(course.price) === 0

  if (isFree) {
    if (!user) {
      return {
        type: CTA_STATES.GUEST_FREE,
        nextUrl: `/login?next=/courses/${course.slug}`,
      }
    }
    return {
      type: CTA_STATES.FREE_ENROLL,
    }
  }

  // Paid course
  if (!user) {
    return {
      type: CTA_STATES.GUEST_BUY,
      nextUrl: `/login?next=/courses/${course.slug}/checkout`,
    }
  }

  return {
    type: CTA_STATES.CAN_BUY,
    checkoutUrl: `/courses/${course.slug}/checkout`,
  }
}
