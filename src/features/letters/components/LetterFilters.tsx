import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Box, Button, MenuItem, Stack } from '@mui/material';
import Grid from '@mui/material/Grid';

import { selectAllPenpals } from '@/features/penpals/store/penpalsSlice';
import { useAppSelector } from '@/hooks/storeHooks';

import {
  type LetterFilter,
  type LetterStatus,
  NO_FILTER,
} from '../store/letterQueries';
import { selectLetterYears } from '../store/lettersSlice';

import { FilterSelect } from './FilterSelect';

interface LetterFiltersProps {
  value: LetterFilter;
  onChange: (value: LetterFilter) => void;
}

export function LetterFilters({ value, onChange }: LetterFiltersProps) {
  const { t } = useTranslation();
  const penpals = useAppSelector(selectAllPenpals);
  const years = useAppSelector(selectLetterYears);

  const [draft, setDraft] = useState<LetterFilter>(value);
  const set = (changes: Partial<LetterFilter>) =>
    setDraft({ ...draft, ...changes });

  const clear = () => {
    setDraft(NO_FILTER);
    onChange(NO_FILTER);
  };

  return (
    <Box
      component="form"
      noValidate
      aria-label={t('letters.filters.title')}
      onSubmit={(event) => {
        event.preventDefault();
        onChange(draft);
      }}
      sx={{
        p: 2.5,
        border: '1px solid',
        borderColor: 'primary.main',
        bgcolor: 'background.paper',
        borderRadius: 2,
      }}
    >
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FilterSelect
            label={t('letters.filters.year')}
            value={draft.year}
            onChange={(value) => set({ year: value })}
          >
            <MenuItem value="">{t('letters.filters.allYears')}</MenuItem>
            {years.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </FilterSelect>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FilterSelect
            label={t('letters.filters.status')}
            value={draft.status}
            onChange={(value) => set({ status: value as LetterStatus })}
          >
            <MenuItem value="all">{t('letters.filters.all')}</MenuItem>
            <MenuItem value="received">{t('recordLetter.received')}</MenuItem>
            <MenuItem value="unreplied">
              {t('letters.filters.unreplied')}
            </MenuItem>
            <MenuItem value="sent">{t('recordLetter.sent')}</MenuItem>
          </FilterSelect>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FilterSelect
            label={t('letters.filters.penpal')}
            value={draft.penpalId}
            onChange={(value) => set({ penpalId: value })}
          >
            <MenuItem value="">{t('letters.filters.allPenpals')}</MenuItem>
            {penpals.map((penpal) => (
              <MenuItem key={penpal.id} value={penpal.id}>
                {penpal.name}
              </MenuItem>
            ))}
          </FilterSelect>
        </Grid>
        <Grid size={12}>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Button type="button" variant="outlined" onClick={clear}>
              {t('letters.filters.clear')}
            </Button>
            <Button type="submit" variant="contained">
              {t('letters.filters.search')}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
