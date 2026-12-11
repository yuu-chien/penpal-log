import { createTheme } from '@mui/material/styles';

// Paper and ink: warm off-white paper, dark brown ink,
// fountain-pen blue as primary and postmark red as secondary.
const paper = '#FAF6EE';
const paperLight = '#FFFDF8';
const ink = '#2F2A24';
const inkMuted = '#6B6258';
const line = 'rgba(47, 42, 36, 0.14)';

// System fonts only (no web font downloads). CJK fonts are listed so each
// platform picks its own built-in Traditional Chinese font.
const sansFont = [
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  '"PingFang TC"',
  '"Noto Sans TC"',
  '"Microsoft JhengHei"',
  'sans-serif',
].join(',');

// Headings: Noto Sans TC if installed (not downloaded), then PingFang on
// Apple devices, then PMingLiU on Windows.
const headingFont = [
  '"Noto Sans TC"',
  '"PingFang TC"',
  '"PMingLiU"',
  'serif',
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
    fontFamily: sansFont,
    h1: { fontFamily: headingFont, fontSize: '1.75rem', fontWeight: 600 },
    h2: { fontFamily: headingFont, fontSize: '1.375rem', fontWeight: 600 },
    h3: { fontFamily: headingFont, fontSize: '1.125rem', fontWeight: 600 },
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
