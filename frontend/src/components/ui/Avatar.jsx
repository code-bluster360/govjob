/** Round photo, or initials on secondary-900 when there is none (theme.md §6). */
export default function Avatar({ name = '', src, className = 'size-10' }) {
  if (src) {
    return <img src={src} alt="" className={`${className} shrink-0 rounded-full bg-surface-3 object-cover`} loading="lazy" />
  }

  const initials = name
    .split(/\s+/)
    .filter((word) => /\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase()

  return (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-secondary-900 font-semibold text-secondary-400`}>
      {initials}
    </span>
  )
}
