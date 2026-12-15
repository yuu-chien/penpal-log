import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';
import { StickyNotePlus, StickyNoteX } from 'lucide-react';

import { AppDialog } from '@/components/AppDialog';
import { selectAllPenpals } from '@/features/penpals/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import { todayLocal } from '@/lib/date';
import type { StorageErrorCode } from '@/storage/errors';

import { LetterFields } from './LetterFields';
import { addLetters } from './lettersSlice';
import {
  recordLettersSchema,
  type RecordLettersValues,
} from './recordLettersSchema';

// A fresh form: one row, received, dated today
const emptyForm = (): RecordLettersValues => ({
  letters: [
    { direction: 'received', penpalId: '', date: todayLocal(), type: '' },
  ],
});

interface RecordLetterDialogProps {
  open: boolean;
  onClose: () => void;
  // Called once the letters are saved, with how many there were
  onSaved: (count: number) => void;
}

// Dialog for recording letters, one row per letter. Opened by the + button.
//
// Give it a new `key` each time it opens: React then builds it afresh, so
// every opening starts with one empty row dated today (even past midnight)
// and no error from last time.
export function RecordLetterDialog({
  open,
  onClose,
  onSaved,
}: RecordLetterDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const [saveError, setSaveError] = useState<StorageErrorCode | null>(null);
  const {
    control,
    handleSubmit,
    getValues,
    formState: { isSubmitting },
  } = useForm<RecordLettersValues>({
    resolver: zodResolver(recordLettersSchema),
    defaultValues: emptyForm(),
  });
  // One entry per row; `id` is a stable key for React, not the letter's id
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'letters',
  });

  // A new row keeps the previous row's direction, date and kind
  const addRow = () => {
    const last = getValues(`letters.${fields.length - 1}`);
    append({ ...last, penpalId: '' });
  };

  const save = async (values: RecordLettersValues) => {
    setSaveError(null);
    try {
      await dispatch(addLetters(values.letters)).unwrap();
      onSaved(values.letters.length);
    } catch (code) {
      // Keep what was typed, so pressing save again is enough
      setSaveError(code as StorageErrorCode);
    }
  };

  // Nothing to pick from: point to the pen pals page instead of the form
  if (penpals.length === 0) {
    return (
      <AppDialog open={open} onClose={onClose} title={t('recordLetter.title')}>
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">
            {t('recordLetter.noPenpals')}
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              onClose();
              void navigate('/penpals');
            }}
          >
            {t('recordLetter.goToPenpals')}
          </Button>
        </Stack>
      </AppDialog>
    );
  }

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={t('recordLetter.title')}
      onSubmit={handleSubmit(save)}
      saving={isSubmitting}
      // Same as the close button: the next opening starts afresh
      actions={
        <Button onClick={onClose} disabled={isSubmitting}>
          {t('common.cancel')}
        </Button>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        {saveError && (
          <Alert severity="error">
            {t(`recordLetter.saveErrors.${saveError}`)}
          </Alert>
        )}
        {fields.map((row, index) => (
          <Stack key={row.id} spacing={2}>
            {index > 0 && <Divider />}
            <LetterFields
              control={control}
              prefix={`letters.${index}.`}
              penpals={penpals}
              action={
                // Only when there is more than one row
                fields.length > 1 && (
                  <IconButton
                    onClick={() => remove(index)}
                    aria-label={t('recordLetter.removeRow')}
                  >
                    <StickyNoteX />
                  </IconButton>
                )
              }
            />
          </Stack>
        ))}
        <Box>
          <Button startIcon={<StickyNotePlus />} onClick={addRow}>
            {t('recordLetter.addAnother')}
          </Button>
        </Box>
      </Stack>
    </AppDialog>
  );
}
