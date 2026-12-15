import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

import { MailPlus } from 'lucide-react';

import type { AppLayoutContext } from '@/components/AppLayout';
import { useAppSelector } from '@/hooks/storeHooks';

import { LetterDetailDialog } from './LetterDetailDialog';
import { LetterFilters } from './LetterFilters';
import { LetterList } from './LetterList';
import { type LetterFilter, matchesFilter, NO_FILTER } from './letterQueries';
import {
  selectLettersNewestFirst,
  selectUnrepliedLetterIds,
} from './lettersSlice';

// Every letter, newest first, grouped by month, with filters on top.
// Tapping a letter opens it in a dialog.
export function LettersPage() {
  const { t } = useTranslation();
  const { openRecord, showMessage } = useOutletContext<AppLayoutContext>();
  const letters = useAppSelector(selectLettersNewestFirst);
  const unrepliedIds = useAppSelector(selectUnrepliedLetterIds);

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
    <>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          mb: 2,
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="h1">{t('letters.title')}</Typography>
        <Button
          variant="contained"
          startIcon={<MailPlus />}
          onClick={openRecord}
          aria-label={t('recordLetter.title')}
        >
          {t('nav.add')}
        </Button>
      </Stack>

      {letters.length === 0 ? (
        // Empty state: one line on what to do, and a button to do it
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t('letters.empty')}</Typography>
          <Button
            variant="contained"
            startIcon={<MailPlus />}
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

      <LetterList letters={shown} onOpen={openDetail} />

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
    </>
  );
}
