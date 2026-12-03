import { expect, it } from 'vitest'
import { pageMetadata, SITE_TITLE } from './seo.js'

it('creates absolute public canonical and image URLs', () => {
  const meta = pageMetadata('/', 'https://govjob.example')
  expect(meta.title).toBe(SITE_TITLE)
  expect(meta.canonical).toBe('https://govjob.example/')
  expect(meta.image).toBe('https://govjob.example/brand/logo.png')
  expect(meta.indexable).toBe(true)
})
it('uses public course content without exposing enrollment or private resource data', () => {
  const meta = pageMetadata('/courses/math', 'https://govjob.example', { title: 'Math', short_description: '<b>Learn</b> mathematics', banner_url: '/storage/math.jpg', facebook_group_url: 'secret-group', materials: ['secret-pdf'] })
  expect(meta.title).toBe('Math | GovJob')
  expect(meta.description).toBe('Learn mathematics')
  expect(meta.image).toBe('https://govjob.example/storage/math.jpg')
  expect(JSON.stringify(meta)).not.toContain('secret')
})
it.each(['/admin', '/admin/courses', '/my-courses/1/materials', '/profile', '/login', '/signup', '/courses/math/checkout', '/unknown'])('does not index %s', path => {
  expect(pageMetadata(path, 'https://govjob.example').indexable).toBe(false)
})
it('does not index missing courses and normalizes trailing slashes', () => {
  expect(pageMetadata('/courses/missing', 'https://govjob.example', null, true).indexable).toBe(false)
  expect(pageMetadata('/courses/', 'https://govjob.example').canonical).toBe('https://govjob.example/courses')
})
it('rejects unsafe image URLs', () => {
  expect(pageMetadata('/courses/math', 'https://govjob.example', { banner_url: 'javascript:alert(1)' }).image).toBe('https://govjob.example/brand/logo.png')
})
