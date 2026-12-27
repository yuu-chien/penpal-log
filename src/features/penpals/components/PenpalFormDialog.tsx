import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  FormHelperText,
  Stack,
  Switch,
  TextField,
} from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import { textLength, toSingleLine } from '@/lib/text';
import type { UpdateErrorCode } from '@/storage/errors';
import type { Penpal } from '@/storage/models';

import {
  PENPAL_LIMITS,
  penpalFormSchema,
  type PenpalFormValues,
} from '../schemas/penpalFormSchema';

const emptyValues: PenpalFormValues = {
  name: '',
  social: '',
  postalCode: '',
  address: '',
  note: '',
  archived: false,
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
  const archiveHintId = useId();
  const [saveError, setSaveError] = useState<UpdateErrorCode | null>(null);
  const {
    register,
    control,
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
          note: toSingleLine(penpal.note),
          archived: penpal.archived,
        }
      : emptyValues,
  });

  // Watched, so going over a limit shows while typing, not only after a failed save
  const values = useWatch({ control });

  // TextField's ref is its outer <div>; RHF needs the <input>, or reset()
  // won't clear the screen
  const field = (name: keyof typeof PENPAL_LIMITS, requiredText?: string) => {
    const { ref, ...rest } = register(name);
    const max = PENPAL_LIMITS[name];
    const length = textLength(values[name] ?? '');
    const isTooLong = length > max;
    return {
      ...rest,
      inputRef: ref,
      error: isTooLong || !!errors[name],
      helperText: isTooLong
        ? t('common.tooLong', { max, length })
        : errors[name] && requiredText,
    };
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
          {...field('name', t('penpalForm.nameRequired'))}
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
          {...field('address', t('penpalForm.addressRequired'))}
        />
        <TextField label={t('penpalForm.note')} {...field('note')} />
        {penpal && (
          <Box>
            <Controller
              name="archived"
              control={control}
              render={({ field: { value, onChange, ref, ...rest } }) => (
                <FormControlLabel
                  label={t('penpalForm.archive')}
                  control={
                    <Switch
                      {...rest}
                      checked={value}
                      onChange={(event) => onChange(event.target.checked)}
                      slotProps={{
                        input: { ref, 'aria-describedby': archiveHintId },
                      }}
                    />
                  }
                />
              )}
            />
            <FormHelperText id={archiveHintId} sx={{ mt: 0 }}>
              {t('penpalForm.archiveHint')}
            </FormHelperText>
          </Box>
        )}
      </Stack>
    </AppDialog>
  );
}
