import { RouterProvider } from 'react-router/dom';

import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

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
        <RouterProvider router={router} />
      </ThemeProvider>
    </Provider>
  );
}

export default App;
