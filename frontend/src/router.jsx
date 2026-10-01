import { createBrowserRouter, Outlet } from 'react-router'
import { FullPageLoader } from './components/layout/Brand.jsx'
import RequireRole from './components/layout/RequireRole.jsx'
import Login from './pages/auth/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import ComingSoon from './pages/public/ComingSoon.jsx'
import RouteError from './pages/RouteError.jsx'

// Code-split pages: the admin area is downloaded only when visited
const page = (load) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    HydrateFallback: FullPageLoader,
    ErrorBoundary: RouteError,
    children: [
      { path: '/', element: <ComingSoon /> },
      { path: '/login', element: <Login /> },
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
