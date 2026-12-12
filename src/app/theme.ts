import { createTheme } from '@mui/material/styles';

// Minimal look: one accent colour (aqua), white and light grey for the rest.
// Light/dark follows the device setting. Every colour below meets WCAG AA
// (4.5 : 1) against the background it is used on; see .claude/docs/ui-ux.md.

// One font stack for headings and body text. System fonts only: nothing is
// downloaded, so Noto Sans TC is used only where it is already installed.
const fontFamily = [
  '"Noto Sans TC"', // if installed
  '-apple-system', // Apple devices, Latin: San Francisco
  'BlinkMacSystemFont',
  '"PingFang TC"', // Apple devices, Chinese
  '"Segoe UI"', // Windows, Latin
  '"Microsoft JhengHei"', // Windows, Chinese
  'sans-serif', // Android falls back to Noto Sans CJK here
].join(',');

export const theme = createTheme({
  // CSS variables let the browser pick light or dark from the device setting
  // before React runs, so the page does not flash the wrong colours.
  cssVariables: { colorSchemeSelector: 'media' },
  colorSchemes: {
    light: {
      palette: {
        // `main` is darker than the aqua itself (#85CED1): MUI uses `main`
        // as text colour for text buttons and links, and the aqua on white
        // is only 1.79 : 1.
        primary: {
          main: '#2F7B7E', // white text on it 4.93 : 1
          dark: '#276568', // hover / pressed
          light: '#85CED1', // the aqua: decoration and highlights only
          contrastText: '#FFFFFF',
        },
        background: { default: '#FFFFFF', paper: '#FFFFFF' },
        text: {
          primary: '#1D2525', // 15.63 : 1 on white
          // Dark enough to read outdoors: 7.41 : 1 on white
          secondary: '#4F5757',
        },
      },
    },
    dark: {
      palette: {
        // The aqua is bright enough on a dark background (10.48 : 1)
        primary: {
          main: '#85CED1',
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
    MuiBottomNavigation: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.default,
        }),
      },
    },
  },
});
