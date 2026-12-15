import { useTranslation } from 'react-i18next';

import {
  Chip,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';

import { selectAllPenpals } from '@/features/penpals/store/penpalsSlice';
import { useAppSelector } from '@/hooks/storeHooks';

import type { LetterFilter } from '../store/letterQueries';

interface LetterFiltersProps {
  value: LetterFilter;
  onChange: (value: LetterFilter) => void;
}

export function LetterFilters({ value, onChange }: LetterFiltersProps) {
  const { t } = useTranslation();
  const penpals = useAppSelector(selectAllPenpals);

  const set = (changes: Partial<LetterFilter>) =>
    onChange({ ...value, ...changes });

  return (
    <Stack
      direction="row"
      sx={{ flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}
    >
      <ToggleButtonGroup
        exclusive
        size="small"
        value={value.direction}
        // Pressing the selected button again gives null; keep the choice
        onChange={(_event, direction: LetterFilter['direction'] | null) => {
          if (direction) set({ direction });
        }}
        aria-label={t('letters.filters.direction')}
      >
        <ToggleButton value="all">{t('letters.filters.all')}</ToggleButton>
        <ToggleButton value="received">
          {t('recordLetter.received')}
        </ToggleButton>
        <ToggleButton value="sent">{t('recordLetter.sent')}</ToggleButton>
      </ToggleButtonGroup>

      <TextField
        select
        size="small"
        label={t('letters.filters.penpal')}
        value={value.penpalId}
        onChange={(event) => set({ penpalId: event.target.value })}
        sx={{ minWidth: 160 }}
      >
        <MenuItem value="">{t('letters.filters.allPenpals')}</MenuItem>
        {penpals.map((penpal) => (
          <MenuItem key={penpal.id} value={penpal.id}>
            {penpal.name}
          </MenuItem>
        ))}
      </TextField>

      <Chip
        label={t('letters.filters.unreplied')}
        variant={value.unrepliedOnly ? 'filled' : 'outlined'}
        color={value.unrepliedOnly ? 'primary' : 'default'}
        onClick={() => set({ unrepliedOnly: !value.unrepliedOnly })}
        // A Chip doesn't tell screen readers it's a toggle by itself
        aria-pressed={value.unrepliedOnly}
      />
    </Stack>
  );
}
