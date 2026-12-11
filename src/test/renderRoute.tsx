import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { ThemeProvider } from '@mui/material/styles';

import { render } from '@testing-library/react';

import { routes } from '@/app/router';
import { theme } from '@/app/theme';

// Render the app's real routes starting at `path`, without touching window.location
export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );

  return router;
}
