import { Toaster as Sonner, toast } from 'sonner'
import { useMediaQuery } from '../../hooks/useMediaQuery.js'

export { toast }

/** Toasts: bottom-center on phones, top-right on desktop (theme.md §5.11). */
export default function Toaster() {
  const isDesktop = useMediaQuery('(min-width: 768px)')

  return (
    <Sonner
      theme="dark"
      position={isDesktop ? 'top-right' : 'bottom-center'}
      toastOptions={{
        style: {
          background: 'var(--color-surface-3)',
          color: 'var(--color-fg)',
          border: '1px solid var(--color-line)',
          fontFamily: 'var(--font-sans)',
        },
      }}
    />
  )
}
