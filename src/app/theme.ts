import { createTheme } from '@mui/material/styles';

// Paper and ink: warm off-white paper, dark brown ink,
// fountain-pen blue as primary and postmark red as secondary.
const paper = '#FAF6EE';
const paperLight = '#FFFDF8';
const ink = '#2F2A24';
const inkMuted = '#6B6258';
const line = 'rgba(47, 42, 36, 0.14)';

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
  palette: {
    mode: 'light',
    primary: { main: '#2B4C7E' },
    secondary: { main: '#B23A3A' },
    background: { default: paper, paper: paperLight },
    text: { primary: ink, secondary: inkMuted },
    divider: line,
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
        root: {
          backgroundColor: paper,
          borderBottom: `1px solid ${line}`,
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    MuiBottomNavigation: {
      styleOverrides: {
        root: { backgroundColor: paper },
      },
    },
  },
});
