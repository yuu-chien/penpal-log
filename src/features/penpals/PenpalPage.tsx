import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useOutletContext, useParams } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Button, Stack, Typography } from '@mui/material';

import type { AppLayoutContext } from '@/components/AppLayout';
import { LetterDetailDialog } from '@/features/letters/LetterDetailDialog';
import { LetterList } from '@/features/letters/LetterList';
import { selectLettersForPenpal } from '@/features/letters/lettersSlice';
import { useAppSelector } from '@/hooks/storeHooks';

import { selectPenpalById } from './penpalsSlice';

// One pen pal: every letter to and from them, newest first.
// Tapping a letter opens it in the same dialog as the letters page.
export function PenpalPage() {
  const { t } = useTranslation();
  const { openRecord, showMessage } = useOutletContext<AppLayoutContext>();
  // The route is /penpals/:penpalId, so it is always there
  const { penpalId = '' } = useParams();
  const penpal = useAppSelector((state) => selectPenpalById(state, penpalId));
  const letters = useAppSelector((state) =>
    selectLettersForPenpal(state, penpalId),
  );

  // The letter in the detail dialog, as on the letters page: its id stays
  // after closing, and a new key on each opening builds the dialog afresh
  const [detailId, setDetailId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailKey, setDetailKey] = useState(0);
  const openDetail = (id: string) => {
    setDetailId(id);
    setDetailKey((key) => key + 1);
    setIsDetailOpen(true);
  };

  const backLink = (
    <Button
      component={RouterLink}
      to="/penpals"
      startIcon={<ArrowBackRounded />}
      sx={{ alignSelf: 'flex-start' }}
    >
      {t('penpal.back')}
    </Button>
  );

  // A wrong link, or a pen pal deleted from the spreadsheet by hand
  if (!penpal) {
    return (
      <Stack spacing={2}>
        {backLink}
        <Typography variant="h1">{t('penpal.notFound')}</Typography>
        <Typography color="text.secondary">
          {t('penpal.notFoundHint')}
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      {backLink}
      <Typography variant="h1">{penpal.name}</Typography>

      {letters.length === 0 ? (
        // Empty state: one line on what to do, and a button to do it
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">
            {t('penpal.empty', { name: penpal.name })}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={openRecord}
          >
            {t('letters.recordFirst')}
          </Button>
        </Stack>
      ) : (
        <LetterList
          letters={letters}
          onOpen={openDetail}
          showPenpalName={false}
        />
      )}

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
