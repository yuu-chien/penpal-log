import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeStore } from '@/app/store';
import { theme } from '@/app/theme';
import { fakeStorage } from '@/test/fakeStorage';

import { DataGate } from './DataGate';
import { GoogleApiError } from './googleApi';

function renderGate(storage: ReturnType<typeof fakeStorage>) {
  render(
    <Provider store={makeStore(undefined, storage)}>
      <ThemeProvider theme={theme}>
        <DataGate>
          <p>The app</p>
        </DataGate>
      </ThemeProvider>
    </Provider>,
  );
}

describe('DataGate', () => {
  it('shows a spinner while loading', () => {
    const storage = fakeStorage();
    storage.loadAll.mockReturnValue(new Promise(() => {}));
    renderGate(storage);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText('正在讀取你的試算表…')).toBeInTheDocument();
    expect(screen.queryByText('The app')).not.toBeInTheDocument();
  });

  it('loads once and then shows the app', async () => {
    const storage = fakeStorage();
    renderGate(storage);

    expect(await screen.findByText('The app')).toBeInTheDocument();
    expect(storage.loadAll).toHaveBeenCalledTimes(1);
  });

  it('explains a failure and loads again on retry', async () => {
    const storage = fakeStorage();
    storage.loadAll.mockRejectedValueOnce(new GoogleApiError(0, 'offline'));
    const user = userEvent.setup();
    renderGate(storage);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '無法連線到 Google',
    );

    await user.click(screen.getByRole('button', { name: '再試一次' }));

    expect(await screen.findByText('The app')).toBeInTheDocument();
    expect(storage.loadAll).toHaveBeenCalledTimes(2);
  });
});
