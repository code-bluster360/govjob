import { createBrowserRouter, Outlet } from 'react-router'
import { FullPageLoader } from './components/layout/Brand.jsx'
import PublicLayout from './components/layout/PublicLayout.jsx'
import RequireRole from './components/layout/RequireRole.jsx'
import Login from './pages/auth/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import RouteError from './pages/RouteError.jsx'

// Code-split pages: lazy loaded on demand
const page = (load) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    HydrateFallback: FullPageLoader,
    ErrorBoundary: RouteError,
    children: [
      // Public pages wrapped in PublicLayout (Navbar + main + Footer)
      {
        path: '/',
        element: <PublicLayout />,
        children: [
          { index: true, lazy: page(() => import('./pages/public/Home.jsx')) },
          { path: 'courses', lazy: page(() => import('./pages/public/CourseCatalog.jsx')) },
          { path: 'courses/:slug', lazy: page(() => import('./pages/public/CourseDetail.jsx')) },
        ],
      },

      // Auth pages (centered card on brand glow)
      { path: '/login', element: <Login /> },
      { path: '/signup', lazy: page(() => import('./pages/auth/Signup.jsx')) },
      { path: '/forgot-password', lazy: page(() => import('./pages/auth/ForgotPassword.jsx')) },

      // Admin Panel
      {
        path: '/admin',
        // A UI gate only: the API enforces roles on every request
        element: (
          <RequireRole roles={['admin']}>
            <Outlet />
          </RequireRole>
        ),
        children: [
          {
            lazy: page(() => import('./components/layout/AdminLayout.jsx')),
            children: [
              { index: true, lazy: page(() => import('./pages/admin/Dashboard.jsx')) },
              { path: 'courses', lazy: page(() => import('./pages/admin/courses/CourseList.jsx')) },
              { path: 'courses/new', lazy: page(() => import('./pages/admin/courses/CourseForm.jsx')) },
              { path: 'courses/:id/edit', lazy: page(() => import('./pages/admin/courses/CourseForm.jsx')) },
              { path: 'categories', lazy: page(() => import('./pages/admin/Categories.jsx')) },
              { path: 'teachers', lazy: page(() => import('./pages/admin/Teachers.jsx')) },
              { path: 'settings', lazy: page(() => import('./pages/admin/Settings.jsx')) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
