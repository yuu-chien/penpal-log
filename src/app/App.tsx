import { RouterProvider } from 'react-router/dom';

import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

import { AuthGate } from '@/auth/AuthGate';

import { router } from './router';
import { makeStore } from './store';
import { theme } from './theme';

const store = makeStore();

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        {/* enableColorScheme: native controls (date input, scrollbars) follow light/dark */}
        <CssBaseline enableColorScheme />
        <AuthGate>
          <RouterProvider router={router} />
        </AuthGate>
      </ThemeProvider>
    </Provider>
  );
}

export default App;
