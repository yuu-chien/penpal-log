import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Alert, Button, Stack, TextField } from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import type { StorageErrorCode } from '@/storage/errors';

import {
  penpalFormSchema,
  type PenpalFormValues,
} from '../schemas/penpalFormSchema';

const emptyValues: PenpalFormValues = {
  name: '',
  social: '',
  postalCode: '',
  address: '',
  note: '',
};

interface PenpalFormDialogProps {
  open: boolean;
  onClose: () => void;
  // Reject with a StorageErrorCode to keep the input and show the error
  onSave: (values: PenpalFormValues) => Promise<void>;
}

export function PenpalFormDialog({
  open,
  onClose,
  onSave,
}: PenpalFormDialogProps) {
  const { t } = useTranslation();
  const [saveError, setSaveError] = useState<StorageErrorCode | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PenpalFormValues>({
    resolver: zodResolver(penpalFormSchema),
    defaultValues: emptyValues,
  });

  // TextField's ref is its outer <div>; RHF needs the <input>, or reset()
  // won't clear the screen
  const field = (name: keyof PenpalFormValues) => {
    const { ref, ...rest } = register(name);
    return { ...rest, inputRef: ref };
  };

  const handleClose = () => {
    reset();
    setSaveError(null);
    onClose();
  };

  const save = async (values: PenpalFormValues) => {
    setSaveError(null);
    try {
      await onSave(values);
      reset();
    } catch (code) {
      setSaveError(code as StorageErrorCode);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={handleClose}
      title={t('penpalForm.addTitle')}
      onSubmit={handleSubmit(save)}
      saving={isSubmitting}
      actions={
        <Button onClick={handleClose} disabled={isSubmitting}>
          {t('common.cancel')}
        </Button>
      }
    >
      {/* pt: room for the first field's label, which sits on its border */}
      <Stack spacing={2} sx={{ pt: 1 }}>
        {saveError && (
          <Alert severity="error">
            {t(`penpalForm.saveErrors.${saveError}`)}
          </Alert>
        )}
        <TextField
          label={t('penpalForm.name')}
          required
          {...field('name')}
          error={!!errors.name}
          helperText={errors.name && t('penpalForm.nameRequired')}
        />
        <TextField label={t('penpalForm.social')} {...field('social')} />
        <TextField
          label={t('penpalForm.postalCode')}
          {...field('postalCode')}
        />
        <TextField
          label={t('penpalForm.address')}
          required
          multiline
          minRows={2}
          {...field('address')}
          error={!!errors.address}
          helperText={errors.address && t('penpalForm.addressRequired')}
        />
        <TextField
          label={t('penpalForm.note')}
          multiline
          minRows={3}
          {...field('note')}
        />
      </Stack>
    </AppDialog>
  );
}
