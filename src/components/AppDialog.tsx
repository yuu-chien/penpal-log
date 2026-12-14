import type { ReactNode, SubmitEventHandler } from 'react';
import { useTranslation } from 'react-i18next';

import CloseIcon from '@mui/icons-material/Close';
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

import { useIsTabletUp } from '@/hooks/useIsTabletUp';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  // Given for forms: the dialog becomes a <form> with a save button
  onSubmit?: SubmitEventHandler<HTMLElement>;
  // While saving, the save button spins and can't be pressed again
  saving?: boolean;
  // More buttons for the bottom bar, before the save button if there is one
  actions?: ReactNode;
}

// The one dialog used across the app: full screen on phones, centered on
// tablets and up, with a title row and a close button. With onSubmit it
// becomes a form, and a save button at the bottom submits it.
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

  // Forms ignore clicks outside them, so a stray tap doesn't throw away what
  // was typed. The close button and Esc still close them.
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
      // Tablets and up: as wide as `sm` (600px), not just as wide as the content
      fullWidth
      maxWidth="sm"
      open={open}
      onClose={handleDialogClose}
      // The whole dialog is the <form>, so the save button below and the
      // fields passed in as children belong to the same form. noValidate:
      // the form's own rules (Zod) validate, not the browser's popups, so
      // fields can still be marked `required` to show the asterisk.
      slotProps={
        onSubmit
          ? {
              // Typed as a form's props: the slot type doesn't know the
              // paper became a <form>, so it would reject noValidate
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
