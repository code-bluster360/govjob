import { BrandLink } from './Brand.jsx'

/** Centered 440px card on the brand glow (theme.md §5.8). */
export default function AuthLayout({ children }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-hero-glow px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex justify-center">
          <BrandLink size="size-10" />
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">{children}</div>
      </div>
    </main>
  )
}
