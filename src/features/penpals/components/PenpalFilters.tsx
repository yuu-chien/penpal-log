import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Collapse, IconButton, MenuItem, Stack } from '@mui/material';
import Grid from '@mui/material/Grid';

import { ChevronDown } from 'lucide-react';

import { FilterPanel } from '@/components/FilterPanel';
import { FilterSelect } from '@/components/FilterSelect';
import { FilterTextField } from '@/components/FilterTextField';
import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import {
  NO_PENPAL_SEARCH,
  type PenpalSearch,
  type PenpalStatus,
} from '../store/penpalQueries';

interface PenpalFiltersProps {
  value: PenpalSearch;
  onChange: (value: PenpalSearch) => void;
}

export function PenpalFilters({ value, onChange }: PenpalFiltersProps) {
  const { t } = useTranslation();
  const isTabletUp = useIsTabletUp();
  const [moreOpen, setMoreOpen] = useState(false);

  const [draft, setDraft] = useState<PenpalSearch>(value);
  const set = (changes: Partial<PenpalSearch>) =>
    setDraft({ ...draft, ...changes });

  const clear = () => {
    setDraft(NO_PENPAL_SEARCH);
    onChange(NO_PENPAL_SEARCH);
  };

  const addressField = (
    <FilterTextField
      label={t('penpals.search.address')}
      value={draft.address}
      onChange={(address) => set({ address })}
    />
  );

  const statusField = (
    <FilterSelect
      label={t('penpals.search.status')}
      value={draft.status}
      onChange={(status) => set({ status: status as PenpalStatus })}
    >
      <MenuItem value="active">{t('penpals.search.active')}</MenuItem>
      <MenuItem value="archived">{t('penpals.search.archived')}</MenuItem>
      <MenuItem value="all">{t('penpals.search.all')}</MenuItem>
    </FilterSelect>
  );

  return (
    <FilterPanel
      label={t('penpals.search.label')}
      onSearch={() => onChange(draft)}
      onClear={clear}
      extraAction={
        !isTabletUp && (
          <IconButton
            aria-label={t('penpals.search.more')}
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
          <FilterTextField
            label={t('penpals.search.name')}
            value={draft.name}
            onChange={(name) => set({ name })}
          />
        </Grid>
        {isTabletUp && (
          <>
            <Grid size={4}>{addressField}</Grid>
            <Grid size={4}>{statusField}</Grid>
          </>
        )}
      </Grid>

      {!isTabletUp && (
        <Collapse in={moreOpen}>
          {/* Spacing goes inside, so nothing is left behind when folded */}
          <Stack spacing={2} sx={{ mt: 2 }}>
            {addressField}
            {statusField}
          </Stack>
        </Collapse>
      )}
    </FilterPanel>
  );
}
