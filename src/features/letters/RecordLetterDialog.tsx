import { useState } from 'react';
import {
  type Control,
  Controller,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import { selectAllPenpals } from '@/features/penpals/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import { todayLocal } from '@/lib/date';
import type { StorageErrorCode } from '@/storage/errors';
import { BUILT_IN_LETTER_TYPES, type Penpal } from '@/storage/models';

import { addLetters } from './lettersSlice';
import {
  type RecordLetterErrorKey,
  type RecordLetterRow,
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
            <LetterRowFields
              index={index}
              control={control}
              penpals={penpals}
              // Only when there is more than one row
              onRemove={fields.length > 1 ? () => remove(index) : undefined}
            />
          </Stack>
        ))}
        <Box>
          <Button startIcon={<AddRounded />} onClick={addRow}>
            {t('recordLetter.addAnother')}
          </Button>
        </Box>
      </Stack>
    </AppDialog>
  );
}

interface LetterRowFieldsProps {
  index: number;
  control: Control<RecordLettersValues>;
  penpals: Penpal[];
  onRemove?: () => void;
}

// The four fields of one row: direction, pen pal, date and kind
function LetterRowFields({
  index,
  control,
  penpals,
  onRemove,
}: LetterRowFieldsProps) {
  const { t } = useTranslation();
  // Re-renders this row when its direction changes, to switch the label
  const direction = useWatch({ control, name: `letters.${index}.direction` });
  // Every field is a Controller: radios and selects need value/onChange.
  // `ref` goes to inputRef, the real input, so a failed save can focus it.
  const name = <K extends keyof RecordLetterRow>(key: K) =>
    `letters.${index}.${key}` as const;
  // Zod's messages are keys under recordLetter.errors
  const errorText = (error?: { message?: string }) =>
    error && t(`recordLetter.errors.${error.message as RecordLetterErrorKey}`);

  return (
    <>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Controller
          name={name('direction')}
          control={control}
          render={({ field }) => (
            <RadioGroup row {...field} aria-label={t('recordLetter.direction')}>
              <FormControlLabel
                value="received"
                control={<Radio />}
                label={t('recordLetter.received')}
              />
              <FormControlLabel
                value="sent"
                control={<Radio />}
                label={t('recordLetter.sent')}
              />
            </RadioGroup>
          )}
        />
        {onRemove && (
          <IconButton
            onClick={onRemove}
            aria-label={t('recordLetter.removeRow')}
          >
            <DeleteOutlineRounded />
          </IconButton>
        )}
      </Stack>

      <Controller
        name={name('penpalId')}
        control={control}
        render={({ field: { ref, ...field }, fieldState: { error } }) => (
          <TextField
            select
            required
            label={
              direction === 'received'
                ? t('recordLetter.sender')
                : t('recordLetter.recipient')
            }
            {...field}
            inputRef={ref}
            error={!!error}
            helperText={errorText(error)}
          >
            {penpals.map((penpal) => (
              <MenuItem key={penpal.id} value={penpal.id}>
                {penpal.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <Controller
        name={name('date')}
        control={control}
        render={({ field: { ref, ...field }, fieldState: { error } }) => (
          <TextField
            type="date"
            required
            label={t('recordLetter.date')}
            {...field}
            inputRef={ref}
            error={!!error}
            helperText={errorText(error)}
            slotProps={{
              // The picker itself won't offer days after today
              htmlInput: { max: todayLocal() },
              // Keep the label above, clear of the browser's yyyy/mm/dd
              inputLabel: { shrink: true },
            }}
          />
        )}
      />

      <Controller
        name={name('type')}
        control={control}
        render={({ field: { ref, ...field }, fieldState: { error } }) => (
          <TextField
            select
            required
            label={t('recordLetter.type')}
            {...field}
            inputRef={ref}
            error={!!error}
            helperText={errorText(error)}
          >
            {BUILT_IN_LETTER_TYPES.map((code) => (
              <MenuItem key={code} value={code}>
                {t(`letterTypes.${code}`)}
              </MenuItem>
            ))}
          </TextField>
        )}
      />
    </>
  );
}
