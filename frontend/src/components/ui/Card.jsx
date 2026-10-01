/** Surface card (theme.md §4: 16px radius). Optional numbered/plain header. */
export default function Card({ title, description, number, actions, id, className = '', children, ...rest }) {
  return (
    <section
      id={id}
      aria-labelledby={title && id ? `${id}-title` : undefined}
      className={`rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 ${className}`}
      {...rest}
    >
      {(title || actions) && (
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 id={id ? `${id}-title` : undefined} className="flex items-center gap-3 text-xl font-bold">
                {number && (
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-900 text-base text-primary-400">
                    {number}
                  </span>
                )}
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}
