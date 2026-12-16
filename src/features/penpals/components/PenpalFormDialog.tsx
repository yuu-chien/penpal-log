import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Alert, Button, Stack, TextField } from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import type { UpdateErrorCode } from '@/storage/errors';
import type { Penpal } from '@/storage/models';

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
  // Reject with an UpdateErrorCode to keep the input and show the error
  onSave: (values: PenpalFormValues) => Promise<void>;
  // Editing when given; read only when the form is first made, so change the key to reopen
  penpal?: Penpal;
}

export function PenpalFormDialog({
  open,
  onClose,
  onSave,
  penpal,
}: PenpalFormDialogProps) {
  const { t } = useTranslation();
  const [saveError, setSaveError] = useState<UpdateErrorCode | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PenpalFormValues>({
    resolver: zodResolver(penpalFormSchema),
    defaultValues: penpal
      ? {
          name: penpal.name,
          social: penpal.social,
          postalCode: penpal.postalCode,
          address: penpal.address,
          note: penpal.note,
        }
      : emptyValues,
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
      setSaveError(code as UpdateErrorCode);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={handleClose}
      title={t(penpal ? 'penpalForm.editTitle' : 'penpalForm.addTitle')}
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
