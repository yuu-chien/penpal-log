import { createTheme } from '@mui/material/styles';

// Every colour meets WCAG AA (4.5 : 1) on the background it is used on

// System fonts only, nothing downloaded: Noto Sans TC only where installed
const fontFamily = [
  '"Noto Sans TC"',
  '-apple-system',
  'BlinkMacSystemFont',
  '"PingFang TC"',
  '"Segoe UI"',
  '"Microsoft JhengHei"',
  'sans-serif', // Android falls back to Noto Sans CJK here
].join(',');

export const theme = createTheme({
  // Picks light or dark before React runs, so the page doesn't flash
  cssVariables: { colorSchemeSelector: 'media' },
  colorSchemes: {
    light: {
      palette: {
        // Not the aqua itself: MUI uses `main` as text colour for links and
        // text buttons, and the aqua on white is only 1.79 : 1
        primary: {
          main: '#2F7B7E', // white text on it 4.93 : 1
          dark: '#276568',
          light: '#85CED1', // the aqua: decoration only
          contrastText: '#FFFFFF',
        },
        background: { default: '#FFFFFF', paper: '#FFFFFF' },
        text: {
          primary: '#1D2525', // 15.63 : 1 on white
          secondary: '#4F5757', // 7.41 : 1, readable outdoors
        },
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#85CED1', // 10.48 : 1 on the dark background
          contrastText: '#0F3B3E', // 6.85 : 1 on the aqua
        },
        background: { default: '#121212', paper: '#1E2222' },
        text: {
          primary: '#E6EBEB', // 13.35 : 1 on paper
          secondary: '#B4BDBD', // 8.38 : 1 on paper
        },
      },
    },
  },
  shape: {
    borderRadius: 6,
  },
  typography: {
    fontFamily,
    h1: { fontSize: '1.75rem', fontWeight: 600 },
    h2: { fontSize: '1.375rem', fontWeight: 600 },
    h3: { fontSize: '1.125rem', fontWeight: 600 },
    button: { textTransform: 'none' },
  },
  components: {
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.default,
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        }),
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
});
