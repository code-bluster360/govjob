import { Outlet } from 'react-router'
import Footer from './Footer.jsx'
import Navbar from './Navbar.jsx'

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg antialiased">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
