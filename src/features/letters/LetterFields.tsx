import type { ReactNode } from 'react';
import {
  type Control,
  Controller,
  type FieldValues,
  type Path,
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Stack,
  TextField,
} from '@mui/material';

import { todayLocal } from '@/lib/date';
import { BUILT_IN_LETTER_TYPES, type Penpal } from '@/storage/models';

import type {
  RecordLetterErrorKey,
  RecordLetterRow,
} from './recordLettersSchema';

interface LetterFieldsProps<T extends FieldValues> {
  control: Control<T>;
  // Where the four fields sit in the form's values: 'letters.0.' for a row
  // of the record form, '' for the edit form, whose fields are at the top
  prefix?: string;
  penpals: Penpal[];
  // A kind not built in, e.g. typed into the sheet by hand, offered after
  // the built-in ones so editing such a letter keeps it
  extraType?: string;
  // Shown at the end of the direction row, e.g. a remove button
  action?: ReactNode;
}

// The four fields of a letter: direction, pen pal, date and kind. Used by
// the record form (once per row) and the edit form in the detail dialog.
export function LetterFields<T extends FieldValues>({
  control,
  prefix = '',
  penpals,
  extraType,
  action,
}: LetterFieldsProps<T>) {
  const { t } = useTranslation();
  // The field's full name in the form. The cast is needed because the form
  // type is generic here; both forms have these four fields at the prefix.
  const name = (key: keyof RecordLetterRow) => `${prefix}${key}` as Path<T>;
  // Re-renders these fields when the direction changes, to switch the label
  const direction = useWatch({ control, name: name('direction') }) as unknown;
  // Zod's messages are keys under recordLetter.errors
  const errorText = (error?: { message?: string }) =>
    error && t(`recordLetter.errors.${error.message as RecordLetterErrorKey}`);

  // Every field is a Controller: radios and selects need value/onChange.
  // `ref` goes to inputRef, the real input, so a failed save can focus it.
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
        {action}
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
            {extraType && <MenuItem value={extraType}>{extraType}</MenuItem>}
          </TextField>
        )}
      />
    </>
  );
}
