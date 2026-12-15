import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

import { render } from '@testing-library/react';

import { routes } from '@/app/router';
import { makeStore, type RootState } from '@/app/store';
import { theme } from '@/app/theme';

import { fakeStorage } from './fakeStorage';

// A memory router leaves window.location alone
export function renderRoute(
  path: string,
  state?: Partial<RootState>,
  storage = fakeStorage(),
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const store = makeStore(state, storage);

  render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <RouterProvider router={router} />
      </ThemeProvider>
    </Provider>,
  );

  return { router, store, storage };
}
