import {
  type Control,
  Controller,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { TextField } from '@mui/material';

import { textLength } from '@/lib/text';

interface LetterTextFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  max: number;
  // Several lines, with the count always shown
  long?: boolean;
}

export function LetterTextField<T extends FieldValues>({
  control,
  name,
  label,
  max,
  long = false,
}: LetterTextFieldProps<T>) {
  const { t } = useTranslation();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { ref, ...field } }) => {
        const length = textLength(field.value as string);
        const isTooLong = length > max;
        return (
          <TextField
            multiline={long}
            minRows={long ? 3 : undefined}
            label={label}
            {...field}
            inputRef={ref}
            error={isTooLong}
            helperText={
              isTooLong
                ? t('common.tooLong', { max, length })
                : long && `${length} / ${max}`
            }
            slotProps={{
              formHelperText: { sx: long ? { textAlign: 'right' } : {} },
            }}
          />
        );
      }}
    />
  );
}
