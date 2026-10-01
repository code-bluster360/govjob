import { t } from './lang/bn.js'

// Phase 0 shell: proves the themed React app builds and serves.
// Real routes, layouts and pages arrive in Phase 2.
export default function App() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-16">
      <div className="max-w-xl text-center">
        <img src="/brand/logo-256.png" alt="" width="96" height="96" className="mx-auto size-24" />
        <h1 lang="en" className="mt-6 text-4xl font-bold">
          Gov<span className="text-accent-500">Job</span>
        </h1>
        <p lang="en" className="mt-1 text-fg-2">
          {t('brand.tagline')}
        </p>
        <p className="mt-6 text-fg-2">{t('brand.audience')}</p>
        <p className="mt-8 inline-flex rounded-full border border-line bg-surface px-4 py-1.5 text-sm text-fg-muted">
          {t('shell.comingSoon')}
        </p>
      </div>
    </main>
  )
}
