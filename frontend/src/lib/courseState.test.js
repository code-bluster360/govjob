import { describe, expect, it } from 'vitest'
import { CTA_STATES, getCourseCtaState } from './courseState.js'

describe('getCourseCtaState', () => {
  const baseCourse = {
    slug: 'math-course',
    price: 3600,
    enrollment_starts_at: '2026-10-01T00:00:00+06:00',
    enrollment_ends_at: '2026-10-31T23:59:59+06:00',
    facebook_group_url: 'https://facebook.com/groups/govjob',
  }

  const studentUser = { id: 10, role: 'student', name: 'রহিম' }
  const adminUser = { id: 1, role: 'admin', name: 'অ্যাডমিন' }

  it('identifies enrolled state and attaches facebook group link', () => {
    const course = { ...baseCourse, viewer: { is_enrolled: true } }
    const state = getCourseCtaState(course, studentUser)
    expect(state.type).toBe(CTA_STATES.ENROLLED)
    expect(state.facebookGroupUrl).toBe('https://facebook.com/groups/govjob')
  })

  it('identifies admin/staff preview state without allowing buying', () => {
    const state = getCourseCtaState(baseCourse, adminUser)
    expect(state.type).toBe(CTA_STATES.STAFF_PREVIEW)
    expect(state.facebookGroupUrl).toBe('https://facebook.com/groups/govjob')
  })

  it('identifies not yet open state before enrollment start', () => {
    const futureCourse = {
      ...baseCourse,
      enrollment_starts_at: '2026-12-01T00:00:00+06:00',
    }
    const state = getCourseCtaState(futureCourse, studentUser, new Date('2026-10-15T00:00:00+06:00'))
    expect(state.type).toBe(CTA_STATES.NOT_OPEN)
  })

  it('identifies closed state after enrollment window end', () => {
    const expiredCourse = {
      ...baseCourse,
      enrollment_ends_at: '2026-09-01T00:00:00+06:00',
    }
    const state = getCourseCtaState(expiredCourse, studentUser, new Date('2026-10-15T00:00:00+06:00'))
    expect(state.type).toBe(CTA_STATES.CLOSED)
  })

  it('identifies guest buy state for unauthenticated viewers', () => {
    const state = getCourseCtaState(baseCourse, null, new Date('2026-10-15T00:00:00+06:00'))
    expect(state.type).toBe(CTA_STATES.GUEST_BUY)
    expect(state.nextUrl).toBe('/login?next=/courses/math-course/checkout')
  })

  it('identifies can buy state for logged in students', () => {
    const state = getCourseCtaState(baseCourse, studentUser, new Date('2026-10-15T00:00:00+06:00'))
    expect(state.type).toBe(CTA_STATES.CAN_BUY)
    expect(state.checkoutUrl).toBe('/courses/math-course/checkout')
  })

  it('identifies free course states for guests and students', () => {
    const freeCourse = { ...baseCourse, price: 0 }
    const guestState = getCourseCtaState(freeCourse, null, new Date('2026-10-15T00:00:00+06:00'))
    expect(guestState.type).toBe(CTA_STATES.GUEST_FREE)

    const studentState = getCourseCtaState(freeCourse, studentUser, new Date('2026-10-15T00:00:00+06:00'))
    expect(studentState.type).toBe(CTA_STATES.FREE_ENROLL)
  })

  it('identifies pending review and payment rejected states', () => {
    const pendingCourse = {
      ...baseCourse,
      viewer: { response: { status: 'pending', transaction_id: 'TXN1' } },
    }
    const pendingState = getCourseCtaState(pendingCourse, studentUser)
    expect(pendingState.type).toBe(CTA_STATES.PENDING_REVIEW)
    expect(pendingState.response.transaction_id).toBe('TXN1')

    const rejectedCourse = {
      ...baseCourse,
      viewer: { response: { status: 'rejected', rejection_reason: 'Invalid Trx' } },
    }
    const rejectedState = getCourseCtaState(rejectedCourse, studentUser)
    expect(rejectedState.type).toBe(CTA_STATES.PAYMENT_REJECTED)
    expect(rejectedState.checkoutUrl).toBe('/courses/math-course/checkout')
  })
})

