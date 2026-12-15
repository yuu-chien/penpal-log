import type { ReactNode, SubmitEventHandler } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  type PaperProps,
  Typography,
} from '@mui/material';

import { X } from 'lucide-react';

import { useIsTabletUp } from '@/hooks/useIsTabletUp';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  onSubmit?: SubmitEventHandler<HTMLElement>;
  saving?: boolean;
  actions?: ReactNode;
}

export function AppDialog({
  open,
  onClose,
  title,
  children,
  onSubmit,
  saving = false,
  actions,
}: AppDialogProps) {
  const isTabletUp = useIsTabletUp();
  const { t } = useTranslation();

  // Forms ignore backdrop clicks, so a stray tap doesn't throw away the input
  const handleDialogClose = (
    _event: object,
    reason: 'backdropClick' | 'escapeKeyDown',
  ) => {
    if (onSubmit && reason === 'backdropClick') return;
    onClose();
  };

  return (
    <Dialog
      fullScreen={!isTabletUp}
      fullWidth
      maxWidth="sm"
      open={open}
      onClose={handleDialogClose}
      // The whole paper is the <form>, so the fields and the save button share
      // it. noValidate: Zod validates; `required` only shows the asterisk.
      slotProps={
        onSubmit
          ? {
              // The slot type doesn't know the paper is a <form> and would
              // reject noValidate
              paper: {
                component: 'form',
                onSubmit,
                noValidate: true,
              } as PaperProps<'form'>,
            }
          : undefined
      }
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center' }}>
        {/* <DialogTitle> is an <h2>, which can't hold a <p> */}
        <Typography component="span" variant="inherit" sx={{ flexGrow: 1 }}>
          {title}
        </Typography>
        <IconButton
          edge="end"
          color="inherit"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>{children}</DialogContent>
      {(onSubmit || actions) && (
        // Keep clear of the iPhone home indicator when full screen
        <DialogActions sx={{ pb: 'calc(8px + env(safe-area-inset-bottom))' }}>
          {actions}
          {onSubmit && (
            <Button type="submit" variant="contained" loading={saving}>
              {t('common.save')}
            </Button>
          )}
        </DialogActions>
      )}
    </Dialog>
  );
}
