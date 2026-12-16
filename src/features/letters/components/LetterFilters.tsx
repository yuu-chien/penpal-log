import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Collapse, IconButton, MenuItem, Stack } from '@mui/material';
import Grid from '@mui/material/Grid';

import { ChevronDown } from 'lucide-react';

import { FilterPanel } from '@/components/FilterPanel';
import { FilterSelect } from '@/components/FilterSelect';
import { selectAllPenpals } from '@/features/penpals/store/penpalsSlice';
import { useAppSelector } from '@/hooks/storeHooks';
import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import {
  type LetterFilter,
  type LetterStatus,
  NO_FILTER,
} from '../store/letterQueries';
import { selectLetterYears } from '../store/lettersSlice';

interface LetterFiltersProps {
  value: LetterFilter;
  onChange: (value: LetterFilter) => void;
}

export function LetterFilters({ value, onChange }: LetterFiltersProps) {
  const { t } = useTranslation();
  const penpals = useAppSelector(selectAllPenpals);
  const years = useAppSelector(selectLetterYears);
  const isTabletUp = useIsTabletUp();
  const [moreOpen, setMoreOpen] = useState(false);

  const [draft, setDraft] = useState<LetterFilter>(value);
  const set = (changes: Partial<LetterFilter>) =>
    setDraft({ ...draft, ...changes });

  const clear = () => {
    setDraft(NO_FILTER);
    onChange(NO_FILTER);
  };

  const statusField = (
    <FilterSelect
      label={t('letters.filters.status')}
      value={draft.status}
      onChange={(value) => set({ status: value as LetterStatus })}
    >
      <MenuItem value="all">{t('letters.filters.all')}</MenuItem>
      <MenuItem value="received">{t('recordLetter.received')}</MenuItem>
      <MenuItem value="unreplied">{t('letters.filters.unreplied')}</MenuItem>
      <MenuItem value="sent">{t('recordLetter.sent')}</MenuItem>
    </FilterSelect>
  );

  const penpalField = (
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
  );

  return (
    <FilterPanel
      label={t('letters.filters.title')}
      onSearch={() => onChange(draft)}
      onClear={clear}
      extraAction={
        !isTabletUp && (
          <IconButton
            aria-label={t('letters.filters.more')}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <ChevronDown
              style={{
                transform: moreOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s',
              }}
            />
          </IconButton>
        )
      }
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
        {isTabletUp && (
          <>
            <Grid size={4}>{statusField}</Grid>
            <Grid size={4}>{penpalField}</Grid>
          </>
        )}
      </Grid>

      {!isTabletUp && (
        <Collapse in={moreOpen}>
          {/* Spacing goes inside, so nothing is left behind when folded */}
          <Stack spacing={2} sx={{ mt: 2 }}>
            {statusField}
            {penpalField}
          </Stack>
        </Collapse>
      )}
    </FilterPanel>
  );
}
