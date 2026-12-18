import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';

import { ArrowDownUp, Check } from 'lucide-react';

import type { PenpalSort } from '../store/penpalQueries';

const SORTS: readonly PenpalSort[] = ['lastReceived', 'name', 'address'];

interface PenpalSortMenuProps {
  value: PenpalSort;
  onChange: (value: PenpalSort) => void;
}

export function PenpalSortMenu({ value, onChange }: PenpalSortMenuProps) {
  const { t } = useTranslation();
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = anchor !== null;
  const label = (sort: PenpalSort) => t(`penpals.sort.${sort}`);

  const choose = (sort: PenpalSort) => {
    onChange(sort);
    setAnchor(null);
  };

  return (
    <>
      <Button
        id={`${id}-button`}
        startIcon={<ArrowDownUp />}
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={t('penpals.sort.button', { sort: label(value) })}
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
        {SORTS.map((sort) => (
          <MenuItem
            key={sort}
            role="menuitemradio"
            aria-checked={sort === value}
            selected={sort === value}
            onClick={() => choose(sort)}
          >
            {/* Every row keeps the icon space, so the names line up */}
            <ListItemIcon>{sort === value && <Check />}</ListItemIcon>
            <ListItemText>{label(sort)}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
