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
import { selectActivePenpals } from '@/features/penpals/store/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import { todayLocal } from '@/lib/date';
import type { StorageErrorCode } from '@/storage/errors';

import {
  recordLettersSchema,
  type RecordLettersValues,
} from '../schemas/recordLettersSchema';
import { addLetters } from '../store/lettersSlice';

import { LetterFields } from './LetterFields';

const emptyForm = (): RecordLettersValues => ({
  letters: [
    { direction: 'received', penpalId: '', date: todayLocal(), type: '' },
  ],
});

interface RecordLetterDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: (count: number) => void;
}

// Give it a new `key` on each opening, so it starts afresh (dated today even past
// midnight) without an effect to reset it
export function RecordLetterDialog({
  open,
  onClose,
  onSaved,
}: RecordLetterDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectActivePenpals);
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
  // `id` in each field is React's key, not the letter's id
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'letters',
  });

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
      setSaveError(code as StorageErrorCode);
    }
  };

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
