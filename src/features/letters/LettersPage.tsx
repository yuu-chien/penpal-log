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
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import type { AppLayoutContext } from '@/components/AppLayout';
import { useAppSelector } from '@/hooks/storeHooks';
import { monthName } from '@/lib/date';
import { BUILT_IN_LETTER_TYPES, type Letter } from '@/storage/models';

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

// Built-in kinds are stored as codes and translated; kinds typed into the
// spreadsheet by hand are shown as they are
function isBuiltInType(
  type: string,
): type is (typeof BUILT_IN_LETTER_TYPES)[number] {
  return (BUILT_IN_LETTER_TYPES as readonly string[]).includes(type);
}

// Every letter, newest first, grouped by month, with filters on top
export function LettersPage() {
  const { t, i18n } = useTranslation();
  const { openRecord } = useOutletContext<AppLayoutContext>();
  const letters = useAppSelector(selectLettersNewestFirst);
  const penpalsById = useAppSelector((state) => state.penpals.entities);
  const unrepliedIds = useAppSelector(selectUnrepliedLetterIds);

  // Filters start cleared each time the page opens
  const [filter, setFilter] = useState<LetterFilter>(NO_FILTER);
  const shown = letters.filter((letter) =>
    matchesFilter(letter, filter, unrepliedIds),
  );

  // "2026 年 12 月" / "December 2026"
  const monthLabel = (month: string) => {
    const [year, monthNumber] = month.split('-').map(Number);
    return t('letters.month', {
      year,
      month: monthNumber,
      monthName: monthName(month, i18n.language, 'long'),
    });
  };

  // "12 月 13 日" / "Dec 13"
  const dayLabel = (date: string) => {
    const [, month, day] = date.split('-').map(Number);
    return t('letters.day', {
      month,
      day,
      monthName: monthName(date, i18n.language, 'short'),
    });
  };

  const typeLabel = (type: string) =>
    isBuiltInType(type) ? t(`letterTypes.${type}`) : type;

  // The sheet may point at a pen pal that was removed by hand
  const penpalName = (letter: Letter) =>
    penpalsById[letter.penpalId]?.name ?? t('letters.unknownPenpal');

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
              <ListItem key={letter.id} disableGutters>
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
              </ListItem>
            ))}
          </List>
        </section>
      ))}
    </Stack>
  );
}
