import { CircleAlert } from 'lucide-react'
import { useRouteError } from 'react-router'
import Button from '../components/ui/Button.jsx'
import { t } from '../lang/bn.js'

/** Last-resort screen when a page crashes or its code fails to load. */
export default function RouteError() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div role="alert" className="flex max-w-md flex-col items-center gap-4 text-center">
        <CircleAlert className="size-12 text-danger" aria-hidden="true" />
        <h1 className="text-2xl font-bold">{t('errors.generic')}</h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="secondary" onClick={() => window.location.reload()}>
            {t('common.retry')}
          </Button>
          <Button variant="primary" as="a" href="/">
            হোমপেজে ফিরে যান
          </Button>
        </div>
      </div>
    </main>
  )
}
