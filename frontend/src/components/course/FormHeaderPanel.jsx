import { Info } from 'lucide-react'

/**
 * The payment-form header description panel (theme.md §5.12). Used by the
 * checkout page and by the admin preview, so both look identical.
 * `html` is sanitized on the server (or comes from the admin's own editor).
 */
export default function FormHeaderPanel({ html }) {
  return (
    <div className="flex gap-3 rounded-xl border border-l-[3px] border-secondary-700 border-l-secondary-400 bg-secondary-900 p-4">
      <Info className="mt-1 size-5 shrink-0 text-secondary-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="prose-govjob" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  )
}
