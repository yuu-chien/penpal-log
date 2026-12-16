import { type ReactNode, useId } from 'react';

import { FormControl, Select, Typography } from '@mui/material';

const fieldSx = {
  '& .MuiInputBase-input': {
    boxSizing: 'border-box',
    height: '3rem',
    padding: '0.75rem',
  },
  '& .MuiOutlinedInput-root': {
    backgroundColor: 'action.hover',
    borderRadius: '10px',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: 'transparent',
  },
  '& .Mui-error .MuiOutlinedInput-notchedOutline': {
    borderColor: 'error.main',
  },
};

interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function FilterSelect({
  label,
  value,
  onChange,
  children,
}: FilterSelectProps) {
  const id = useId();
  const labelId = `${id}-label`;

  return (
    <FormControl fullWidth sx={fieldSx}>
      <Typography
        id={labelId}
        component="label"
        color="text.secondary"
        sx={{ mb: 0.5 }}
      >
        {label}
      </Typography>
      <Select
        labelId={labelId}
        displayEmpty
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </Select>
    </FormControl>
  );
}
