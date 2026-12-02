import type { RouteObject } from 'react-router'
import { LoginPage } from './auth/LoginPage'
import { RegisterPage } from './auth/RegisterPage'
import { VerifyEmailPage } from './auth/VerifyEmailPage'
import { AppShell } from './shell/AppShell'
import { AllProjectsPage } from './projects/AllProjectsPage'
import { BoardPage } from './projects/BoardPage'
import { NotFoundPage } from './shell/Pages'
import type { PageHandle } from './shell/usePageTitle'

// Development builds only; production builds drop the gallery and its code.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/components',
        lazy: async () => ({
          Component: (await import('./dev/ComponentGallery')).ComponentGallery,
        }),
      },
    ]
  : []

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  ...devRoutes,
  {
    // Unknown paths sit inside the signed-in shell, so an anonymous visitor is sent to login first.
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <AllProjectsPage />,
        handle: { title: 'All projects' } satisfies PageHandle,
      },
      {
        path: 'projects/:key/board',
        element: <BoardPage />,
        handle: { title: 'Board', isProjectPage: true } satisfies PageHandle,
      },
      {
        path: '*',
        element: <NotFoundPage />,
        handle: { title: 'Page not found' } satisfies PageHandle,
      },
    ],
  },
]
