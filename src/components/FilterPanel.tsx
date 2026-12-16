import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Box, Button, Stack } from '@mui/material';

interface FilterPanelProps {
  // Names the form for screen readers
  label: string;
  onSearch: () => void;
  onClear: () => void;
  // Sits at the right end of the button row, e.g. a "more filters" toggle
  extraAction?: ReactNode;
  children: ReactNode;
}

export function FilterPanel({
  label,
  onSearch,
  onClear,
  extraAction,
  children,
}: FilterPanelProps) {
  const { t } = useTranslation();

  return (
    <Box
      component="form"
      noValidate
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch();
      }}
      sx={{
        p: 2,
        border: '1px solid',
        borderColor: 'primary.main',
        bgcolor: 'background.paper',
        borderRadius: 2,
      }}
    >
      {children}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          mt: 2,
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
        }}
      >
        <Button type="button" variant="outlined" onClick={onClear}>
          {t('common.clear')}
        </Button>
        <Button type="submit" variant="contained">
          {t('common.search')}
        </Button>
        {extraAction && (
          // Out of the flow, so Clear and Search stay centred
          <Box sx={{ position: 'absolute', right: 0 }}>{extraAction}</Box>
        )}
      </Stack>
    </Box>
  );
}
