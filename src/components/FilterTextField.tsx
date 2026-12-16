import { useId } from 'react';

import { FormControl, TextField, Typography } from '@mui/material';

import { filterFieldSx } from './filterFieldSx';

interface FilterTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function FilterTextField({
  label,
  value,
  onChange,
  placeholder,
}: FilterTextFieldProps) {
  const id = useId();

  return (
    <FormControl fullWidth sx={filterFieldSx}>
      <Typography
        component="label"
        htmlFor={id}
        color="text.secondary"
        sx={{ mb: 0.5 }}
      >
        {label}
      </Typography>
      <TextField
        id={id}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </FormControl>
  );
}
