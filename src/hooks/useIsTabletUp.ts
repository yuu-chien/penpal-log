import { useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';

// True from 600px wide (MUI's `sm`): tablets and up get the side navigation
// and centered dialogs. noSsr gives the real answer on the first render, so
// the phone layout doesn't flash on tablets.
export function useIsTabletUp() {
  return useMediaQuery((theme: Theme) => theme.breakpoints.up('sm'), {
    noSsr: true,
  });
}
