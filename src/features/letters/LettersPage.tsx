import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import CallMadeRounded from '@mui/icons-material/CallMadeRounded';
import CallReceivedRounded from '@mui/icons-material/CallReceivedRounded';
import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import type { AppLayoutContext } from '@/components/AppLayout';
import { useAppSelector } from '@/hooks/storeHooks';

import { LetterDetailDialog } from './LetterDetailDialog';
import { LetterFilters } from './LetterFilters';
import {
  groupByMonth,
  type LetterFilter,
  matchesFilter,
  NO_FILTER,
} from './letterQueries';
import {
  selectLettersNewestFirst,
  selectUnrepliedLetterIds,
} from './lettersSlice';
import { useLetterLabels } from './useLetterLabels';

// Every letter, newest first, grouped by month, with filters on top.
// Tapping a letter opens it in a dialog.
export function LettersPage() {
  const { t } = useTranslation();
  const { openRecord, showMessage } = useOutletContext<AppLayoutContext>();
  const letters = useAppSelector(selectLettersNewestFirst);
  const unrepliedIds = useAppSelector(selectUnrepliedLetterIds);
  const { monthLabel, dayLabel, typeLabel, penpalName } = useLetterLabels();

  // The letter in the detail dialog. Its id stays after closing, so the
  // dialog keeps showing it while it fades out.
  const [detailId, setDetailId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // A new key on each opening builds the dialog afresh (see LetterDetailDialog)
  const [detailKey, setDetailKey] = useState(0);
  const openDetail = (id: string) => {
    setDetailId(id);
    setDetailKey((key) => key + 1);
    setIsDetailOpen(true);
  };

  // Filters start cleared each time the page opens
  const [filter, setFilter] = useState<LetterFilter>(NO_FILTER);
  const shown = letters.filter((letter) =>
    matchesFilter(letter, filter, unrepliedIds),
  );

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('letters.title')}</Typography>

      {letters.length === 0 ? (
        // Empty state: one line on what to do, and a button to do it
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t('letters.empty')}</Typography>
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={openRecord}
          >
            {t('letters.recordFirst')}
          </Button>
        </Stack>
      ) : (
        <LetterFilters value={filter} onChange={setFilter} />
      )}

      {letters.length > 0 && shown.length === 0 && (
        // Nothing matches: say so, and offer the way back
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">
            {t('letters.filters.noMatch')}
          </Typography>
          <Button variant="outlined" onClick={() => setFilter(NO_FILTER)}>
            {t('letters.filters.clear')}
          </Button>
        </Stack>
      )}

      {groupByMonth(shown).map((group) => (
        <section key={group.month}>
          <Typography variant="subtitle2" component="h2" color="text.secondary">
            {monthLabel(group.month)}
          </Typography>
          <List disablePadding aria-label={monthLabel(group.month)}>
            {group.letters.map((letter) => (
              // The <li> holds a button, so each letter is one tap target
              // that keyboards can reach too
              <ListItem key={letter.id} disablePadding>
                <ListItemButton
                  onClick={() => openDetail(letter.id)}
                  sx={{ px: 1, borderRadius: 1 }}
                >
                  <ListItemIcon>
                    {/* titleAccess names the icon for screen readers */}
                    {letter.direction === 'received' ? (
                      <CallReceivedRounded
                        titleAccess={t('recordLetter.received')}
                      />
                    ) : (
                      <CallMadeRounded titleAccess={t('recordLetter.sent')} />
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={`${penpalName(letter)} · ${typeLabel(letter.type)}`}
                    secondary={letter.summary || undefined}
                  />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ flexShrink: 0, ml: 2 }}
                  >
                    {dayLabel(letter.date)}
                  </Typography>
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </section>
      ))}

      <LetterDetailDialog
        key={detailKey}
        letterId={detailId}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onDeleted={() => {
          setIsDetailOpen(false);
          showMessage(t('letterDetail.deleted'));
        }}
      />
    </Stack>
  );
}
