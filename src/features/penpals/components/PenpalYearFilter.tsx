import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';

import { CalendarDays, Check } from 'lucide-react';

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
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = anchor !== null;
  const label = (year: string) => year || t('letters.filters.allYears');

  const choose = (year: string) => {
    onChange(year);
    setAnchor(null);
  };

  return (
    <>
      <Button
        id={`${id}-button`}
        startIcon={<CalendarDays />}
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={t('penpal.yearButton', { year: label(value) })}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        sx={{ alignSelf: 'flex-end' }}
      >
        {label(value)}
      </Button>
      <Menu
        id={`${id}-menu`}
        anchorEl={anchor}
        open={open}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-labelledby': `${id}-button` } }}
      >
        {['', ...years].map((year) => (
          <MenuItem
            key={year}
            role="menuitemradio"
            aria-checked={year === value}
            selected={year === value}
            onClick={() => choose(year)}
          >
            {/* Every row keeps the icon space, so the years line up */}
            <ListItemIcon>{year === value && <Check />}</ListItemIcon>
            <ListItemText>{label(year)}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
