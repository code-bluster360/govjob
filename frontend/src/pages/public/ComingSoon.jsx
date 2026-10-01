import { Wordmark } from '../../components/layout/Brand.jsx'
import { t } from '../../lang/bn.js'

// Placeholder home until the public site arrives in Phase 2.
export default function ComingSoon() {
  return (
    <main className="grid min-h-dvh place-items-center bg-hero-glow px-4 py-16">
      <div className="max-w-xl text-center">
        <img src="/brand/logo-256.png" alt="" width="96" height="96" className="mx-auto size-24" />
        <h1 className="mt-6">
          <Wordmark className="text-4xl" />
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
