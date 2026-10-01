import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney, formatNumber, toDateTimeInput } from './format.js'
import { toFormData } from './formData.js'
import { normalizeMobile } from './mobile.js'

describe('format', () => {
  it('uses Bangla digits on public pages and Latin digits in the admin panel', () => {
    expect(formatMoney(4500)).toBe('৳৪,৫০০')
    expect(formatMoney(4500, { latin: true })).toBe('৳ 4,500')
    expect(formatNumber(15)).toBe('১৫')
    expect(formatMoney(null)).toBe('')
  })

  it('formats dates in Dhaka time', () => {
    expect(formatDate('2026-11-15T20:00:00+06:00', { latin: true })).toContain('15')
    expect(formatDate('2026-11-15T20:00:00+06:00')).toContain('১৫')
    expect(formatDate('not a date')).toBe('')
  })

  it('turns API timestamps into datetime-local values', () => {
    expect(toDateTimeInput('2026-11-15T20:00:00+06:00')).toBe('2026-11-15T20:00')
    expect(toDateTimeInput(null)).toBe('')
  })
})

describe('normalizeMobile', () => {
  it.each([
    ['01712345678', '01712345678'],
    ['+880 1712-345678', '01712345678'],
    ['০১৭১২৩৪৫৬৭৮', '01712345678'],
    ['01212345678', null],
    ['', null],
  ])('%s → %s', (input, expected) => {
    expect(normalizeMobile(input)).toBe(expected)
  })
})

describe('toFormData', () => {
  it('encodes values the way Laravel reads them', () => {
    const file = new File(['x'], 'banner.jpg', { type: 'image/jpeg' })
    const data = toFormData({
      title: 'Math',
      price: 4500,
      offer_price: null,
      is_featured: true,
      form_is_active: false,
      teacher_ids: [3, 7],
      features: [{ text: 'Live', icon: 'live' }],
      banner: file,
      skipped: undefined,
    })

    expect(data.get('title')).toBe('Math')
    expect(data.get('price')).toBe('4500')
    expect(data.get('offer_price')).toBe('')
    expect(data.get('is_featured')).toBe('1')
    expect(data.get('form_is_active')).toBe('0')
    expect(data.getAll('teacher_ids[]')).toEqual(['3', '7'])
    expect(data.get('features[0][text]')).toBe('Live')
    expect(data.get('features[0][icon]')).toBe('live')
    expect(data.get('banner')).toBeInstanceOf(File)
    expect(data.has('skipped')).toBe(false)
  })
})
