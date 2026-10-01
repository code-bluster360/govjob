import { Outlet } from 'react-router'
import ErrorBoundary from '../ui/ErrorBoundary.jsx'
import Footer from './Footer.jsx'
import Navbar from './Navbar.jsx'

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg antialiased">
      <Navbar />
      <main className="flex-1">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}
