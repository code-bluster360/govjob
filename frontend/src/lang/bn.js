// Every user-facing UI string (Bangla). Look strings up with t('group.key').
const bn = {
  brand: {
    name: 'GovJob',
    tagline: 'Ultimus to Job seeker',
    audience:
      'বিসিএস, বাংলাদেশ ব্যাংক, বিপিএসসি, সরকারি ব্যাংক, এনটিআরসিএ, প্রাথমিক শিক্ষক ও প্রাথমিক প্রধান শিক্ষক নিয়োগ প্রস্তুতি — চাকরি ও এনটিআরসিএ প্রার্থীদের জন্য।',
  },
  shell: {
    comingSoon: 'ওয়েবসাইটের কাজ চলছে — শীঘ্রই আসছে',
  },
}

export function t(key) {
  const value = key.split('.').reduce((node, part) => node?.[part], bn)
  if (typeof value !== 'string') {
    if (import.meta.env.DEV) console.warn(`Missing translation: ${key}`)
    return key
  }
  return value
}

export default bn
