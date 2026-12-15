import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useOutletContext, useParams } from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

import { ArrowLeft, MailPlus } from 'lucide-react';

import type { AppLayoutContext } from '@/components/AppLayout';
import { LetterDetailDialog } from '@/features/letters/components/LetterDetailDialog';
import { LetterList } from '@/features/letters/components/LetterList';
import { selectLettersForPenpal } from '@/features/letters/store/lettersSlice';
import { useAppSelector } from '@/hooks/storeHooks';

import { selectPenpalById } from '../store/penpalsSlice';

export function PenpalPage() {
  const { t } = useTranslation();
  const { openRecord, showMessage } = useOutletContext<AppLayoutContext>();
  // The route is /penpals/:penpalId, so it is always there
  const { penpalId = '' } = useParams();
  const penpal = useAppSelector((state) => selectPenpalById(state, penpalId));
  const letters = useAppSelector((state) =>
    selectLettersForPenpal(state, penpalId),
  );

  // detailId stays after closing, so the dialog keeps its content while it fades out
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
      startIcon={<ArrowLeft />}
      sx={{ alignSelf: 'flex-start' }}
    >
      {t('penpal.back')}
    </Button>
  );

  // A wrong link, or a pen pal deleted from the sheet by hand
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
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">
            {t('penpal.empty', { name: penpal.name })}
          </Typography>
          <Button
            variant="contained"
            startIcon={<MailPlus />}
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
