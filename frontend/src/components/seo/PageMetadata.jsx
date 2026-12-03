import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchCourse } from '../../api/public.js'
import { pageMetadata } from '../../lib/seo.js'

function meta(attribute, key, content) {
  let node = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!node) { node = document.createElement('meta'); node.setAttribute(attribute, key); document.head.appendChild(node) }
  node.content = content
}

export default function PageMetadata() {
  const { pathname, search } = useLocation()
  const match = pathname.match(/^\/courses\/([^/]+)\/?$/)
  const slug = match?.[1]
  const course = useQuery({ queryKey: ['course', slug], queryFn: () => fetchCourse(slug), enabled: Boolean(slug) })
  useEffect(() => {
    let origin = window.location.origin
    try { if (import.meta.env.VITE_SITE_URL) origin = new URL(import.meta.env.VITE_SITE_URL).origin } catch { /* Use the current site origin. */ }
    const data = pageMetadata(pathname, origin, slug ? course.data : null, slug && course.error?.response?.status === 404)
    document.title = data.title
    meta('name', 'description', data.description)
    meta('name', 'robots', data.indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow')
    meta('property', 'og:title', data.title)
    meta('property', 'og:description', data.description)
    meta('property', 'og:type', 'website')
    meta('property', 'og:site_name', 'GovJob')
    meta('property', 'og:locale', 'bn_BD')
    meta('property', 'og:url', data.canonical)
    meta('property', 'og:image', data.image)
    meta('property', 'og:image:alt', slug && course.data ? course.data.title : 'GovJob')
    meta('name', 'twitter:card', 'summary_large_image')
    meta('name', 'twitter:title', data.title)
    meta('name', 'twitter:description', data.description)
    meta('name', 'twitter:image', data.image)
    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical) }
    canonical.href = data.canonical
  }, [pathname, search, slug, course.data, course.error])
  return null
}
