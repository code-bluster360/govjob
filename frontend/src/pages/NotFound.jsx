import { ButtonLink } from '../components/ui/Button.jsx'
import { t } from '../lang/bn.js'

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-hero-glow px-4">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <p lang="en" className="font-display text-6xl font-extrabold text-primary-400">
          404
        </p>
        <h1 className="text-2xl font-bold">{t('errors.notFound')}</h1>
        <p className="text-fg-2">{t('errors.notFoundHint')}</p>
        <ButtonLink to="/" variant="secondary" className="mt-3">
          {t('errors.goHome')}
        </ButtonLink>
      </div>
    </main>
  )
}
