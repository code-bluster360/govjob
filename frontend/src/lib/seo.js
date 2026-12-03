export const SITE_TITLE = 'GovJob — বিসিএস ও সরকারি চাকরির প্রস্তুতি'
export const SITE_DESCRIPTION = 'বিসিএস, ব্যাংক, এনটিআরসিএ ও প্রাথমিক শিক্ষক নিয়োগ পরীক্ষার প্রস্তুতি নিন GovJob-এর অনলাইন কোর্স, ভিডিও ক্লাস ও স্টাডি ম্যাটেরিয়ালস দিয়ে।'

const pages = {
  '/': [SITE_TITLE, SITE_DESCRIPTION],
  '/courses': ['অনলাইন কোর্স | GovJob', 'বিসিএস, ব্যাংক ও সরকারি চাকরির প্রস্তুতির জন্য GovJob-এর অনলাইন কোর্সগুলো দেখুন। কোর্সের সিলেবাস, শিক্ষক ও ভর্তি তথ্য জানুন।'],
  '/free-classes': ['ফ্রি ভিডিও ক্লাস | GovJob', 'বিসিএস ও সরকারি চাকরির প্রস্তুতিতে GovJob-এর ফ্রি ভিডিও ক্লাস দেখুন এবং নিজের প্রস্তুতি যাচাই করুন।'],
  '/privacy': ['গোপনীয়তা নীতি | GovJob', 'GovJob কীভাবে আপনার ব্যক্তিগত তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখে তা জানুন।'],
  '/terms': ['ব্যবহারের শর্তাবলি | GovJob', 'GovJob-এর কোর্সে ভর্তি, অনলাইন ক্লাস ও সেবা ব্যবহারের শর্তাবলি পড়ুন।'],
  '/refund': ['রিফান্ড নীতি | GovJob', 'GovJob-এর কোর্স ফি ফেরত ও রিফান্ড আবেদনের নিয়ম জানুন।'],
}

export function pageMetadata(pathname, origin, course, notFound = false) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const isCourse = /^\/courses\/[^/]+$/.test(path)
  const page = pages[path]
  const title = course?.title ? `${course.title} | GovJob` : page?.[0] ?? (isCourse ? 'কোর্সের বিস্তারিত | GovJob' : 'GovJob')
  const description = (course?.short_description || page?.[1] || SITE_DESCRIPTION).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 170)
  const canonical = new URL(path, origin).href
  let image = new URL('/brand/logo.png', origin).href
  try {
    const candidate = new URL(course?.banner_urls?.detail || course?.banner_url || image, origin)
    if (['https:', 'http:'].includes(candidate.protocol)) image = candidate.href
  } catch { /* Keep the brand image if a course image URL is invalid. */ }
  return { title, description, canonical, image, indexable: Boolean(page || isCourse) && !notFound }
}
