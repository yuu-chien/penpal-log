import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import CloseIcon from '@mui/icons-material/Close';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';

import { useIsTabletUp } from '@/hooks/useIsTabletUp';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

// The one dialog used across the app: full screen on phones, centered on
// tablets and up, with a title row and a close button.
export function AppDialog({ open, onClose, title, children }: AppDialogProps) {
  const isTabletUp = useIsTabletUp();
  const { t } = useTranslation();

  return (
    <Dialog
      fullScreen={!isTabletUp}
      // Tablets and up: as wide as `sm` (600px), not just as wide as the content
      fullWidth
      maxWidth="sm"
      open={open}
      onClose={onClose}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center' }}>
        {/* A span: <DialogTitle> is an <h2>, which can't hold a <p>.
            variant="inherit" keeps the title's font size. */}
        <Typography component="span" variant="inherit" sx={{ flexGrow: 1 }}>
          {title}
        </Typography>
        <IconButton
          edge="end"
          color="inherit"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>{children}</DialogContent>
    </Dialog>
  );
}
