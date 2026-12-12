import { createHashRouter, type RouteObject } from 'react-router';

import { AppLayout } from '@/components/AppLayout';
import { NotFoundPage } from '@/components/NotFoundPage';
import { RouteErrorPage } from '@/components/RouteErrorPage';
import { HomePage } from '@/features/home/HomePage';
import { LettersPage } from '@/features/letters/LettersPage';
import { PenpalPage } from '@/features/penpals/PenpalPage';
import { PenpalsPage } from '@/features/penpals/PenpalsPage';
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
          { index: true, element: <HomePage /> },
          { path: 'letters', element: <LettersPage /> },
          { path: 'penpals', element: <PenpalsPage /> },
          { path: 'penpals/:penpalId', element: <PenpalPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

// Hash mode (#/settings): GitHub Pages can't rewrite deep links to index.html
export const router = createHashRouter(routes);
