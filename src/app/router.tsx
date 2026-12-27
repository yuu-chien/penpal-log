import { createHashRouter, type RouteObject } from 'react-router';

import { PublicPages } from '@/auth/PublicPages';
import { RequireSignIn } from '@/auth/RequireSignIn';
import { AppLayout } from '@/components/AppLayout';
import { NotFoundPage } from '@/components/NotFoundPage';
import { RouteErrorPage } from '@/components/RouteErrorPage';
import { AboutPage } from '@/features/about/AboutPage';
import { HomePage } from '@/features/home/HomePage';
import { LettersPage } from '@/features/letters/pages/LettersPage';
import { PenpalPage } from '@/features/penpals/pages/PenpalPage';
import { PenpalsPage } from '@/features/penpals/pages/PenpalsPage';
import { PrivacyRoute } from '@/features/privacy/PrivacyRoute';
import { SettingsPage } from '@/features/settings/SettingsPage';

// Exported separately so tests can render the same routes with a memory router
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    // Fallback if the layout itself fails
    errorElement: <RouteErrorPage />,
    children: [
      {
        // Page errors render inside the layout, so the navigation stays usable
        errorElement: <RouteErrorPage />,
        children: [
          {
            element: <RequireSignIn />,
            children: [
              { index: true, element: <HomePage /> },
              { path: 'letters', element: <LettersPage /> },
              { path: 'penpals', element: <PenpalsPage /> },
              { path: 'penpals/:penpalId', element: <PenpalPage /> },
              { path: 'settings', element: <SettingsPage /> },
            ],
          },
          {
            // Readable before signing in, as Google's verification asks
            element: <PublicPages />,
            children: [
              { path: 'about', element: <AboutPage /> },
              { path: 'privacy', element: <PrivacyRoute /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

// Hash mode (#/settings): GitHub Pages can't rewrite deep links to index.html
export const router = createHashRouter(routes);
