import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Grid, MenuItem } from '@mui/material';

import { FilterPanel } from '@/components/FilterPanel';
import { FilterSelect } from '@/components/FilterSelect';

interface PenpalYearFilterProps {
  years: readonly string[];
  // YYYY, or '' for every year
  value: string;
  onChange: (value: string) => void;
}

export function PenpalYearFilter({
  years,
  value,
  onChange,
}: PenpalYearFilterProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value);

  const clear = () => {
    setDraft('');
    onChange('');
  };

  return (
    <FilterPanel
      label={t('letters.filters.title')}
      onSearch={() => onChange(draft)}
      onClear={clear}
    >
      <Grid container>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FilterSelect
            label={t('letters.filters.year')}
            value={draft}
            onChange={setDraft}
          >
            <MenuItem value="">{t('letters.filters.allYears')}</MenuItem>
            {years.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </FilterSelect>
        </Grid>
      </Grid>
    </FilterPanel>
  );
}
