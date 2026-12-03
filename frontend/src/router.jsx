import { createBrowserRouter, Outlet } from 'react-router'
import PageMetadata from './components/seo/PageMetadata.jsx'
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
    element: <><PageMetadata /><Outlet /></>,
    HydrateFallback: FullPageLoader,
    ErrorBoundary: RouteError,
    children: [
      // Public & Student pages wrapped in PublicLayout (Navbar + main + Footer)
      {
        path: '/',
        element: <PublicLayout />,
        children: [
          { index: true, lazy: page(() => import('./pages/public/Home.jsx')) },
          { path: 'courses', lazy: page(() => import('./pages/public/CourseCatalog.jsx')) },
          { path: 'courses/:slug', lazy: page(() => import('./pages/public/CourseDetail.jsx')) },
          { path: 'free-classes', lazy: page(() => import('./pages/public/FreeVideosPage.jsx')) },
          { path: 'privacy', lazy: page(() => import('./pages/public/PolicyPage.jsx')) },
          { path: 'terms', lazy: page(() => import('./pages/public/PolicyPage.jsx')) },
          { path: 'refund', lazy: page(() => import('./pages/public/PolicyPage.jsx')) },

          // Student routes (requires role student)
          {
            path: 'courses/:slug/checkout',
            element: (
              <RequireRole roles={['student']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, lazy: page(() => import('./pages/student/CheckoutPage.jsx')) },
            ],
          },
          {
            path: 'my-courses',
            element: (
              <RequireRole roles={['student']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, lazy: page(() => import('./pages/student/MyCoursesPage.jsx')) },
              { path: ':id/materials', lazy: page(() => import('./pages/student/CourseMaterialsPage.jsx')) },
            ],
          },
          {
            path: 'my-payments',
            element: (
              <RequireRole roles={['student']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, lazy: page(() => import('./pages/student/MyPaymentsPage.jsx')) },
            ],
          },

          // User profile settings (accessible to any authenticated user)
          {
            path: 'profile',
            element: (
              <RequireRole roles={['student', 'admin', 'staff']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, lazy: page(() => import('./pages/student/ProfilePage.jsx')) },
            ],
          },
        ],
      },

      { path: '/player-demo', lazy: page(() => import('./pages/public/PlayerDemo.jsx')) },

      // Auth pages (centered card on brand glow)
      { path: '/login', element: <Login /> },
      { path: '/signup', lazy: page(() => import('./pages/auth/Signup.jsx')) },
      { path: '/forgot-password', lazy: page(() => import('./pages/auth/ForgotPassword.jsx')) },

      // Admin & Staff Panel
      {
        path: '/admin',
        element: (
          <RequireRole roles={['admin', 'staff']}>
            <Outlet />
          </RequireRole>
        ),
        children: [
          {
            lazy: page(() => import('./components/layout/AdminLayout.jsx')),
            children: [
              // Shared routes (admin + staff)
              { index: true, lazy: page(() => import('./pages/admin/Dashboard.jsx')) },
              { path: 'form-responses', lazy: page(() => import('./pages/admin/FormResponsesPage.jsx')) },
              { path: 'enrollments', lazy: page(() => import('./pages/admin/EnrollmentsPage.jsx')) },
              { path: 'students', lazy: page(() => import('./pages/admin/StudentsPage.jsx')) },
              { path: 'free-videos', lazy: page(() => import('./pages/admin/FreeVideosAdminPage.jsx')) },

              { path: 'course-materials/:id?', lazy: page(() => import('./pages/admin/courses/CourseMaterials.jsx')) },

              // Admin-only routes
              { path: 'activity-logs', element: <RequireRole roles={['admin']}><Outlet /></RequireRole>, children: [{ index: true, lazy: page(() => import('./pages/admin/ActivityLogs.jsx')) }] },
              {
                path: 'reports',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/ReportsPage.jsx')) },
                ],
              },
              {
                path: 'staff',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/StaffPage.jsx')) },
                ],
              },
              {
                path: 'courses',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/courses/CourseList.jsx')) },
                  { path: 'new', lazy: page(() => import('./pages/admin/courses/CourseForm.jsx')) },
                  { path: ':id/edit', lazy: page(() => import('./pages/admin/courses/CourseForm.jsx')) },
                ],
              },
              {
                path: 'categories',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/Categories.jsx')) },
                ],
              },
              {
                path: 'teachers',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/Teachers.jsx')) },
                ],
              },
              {
                path: 'settings',
                element: (
                  <RequireRole roles={['admin']}>
                    <Outlet />
                  </RequireRole>
                ),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/Settings.jsx')) },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
