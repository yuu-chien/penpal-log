import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useOutletContext, useParams } from 'react-router';

import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  MailPlus,
  UserRoundPen,
} from 'lucide-react';

import type { AppLayoutContext } from '@/components/AppLayout';
import { LetterDetailDialog } from '@/features/letters/components/LetterDetailDialog';
import { LetterList } from '@/features/letters/components/LetterList';
import {
  countByDirection,
  yearsOf,
} from '@/features/letters/store/letterQueries';
import { selectLettersForPenpal } from '@/features/letters/store/lettersSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import type { UpdateErrorCode } from '@/storage/errors';

import { PenpalFormDialog } from '../components/PenpalFormDialog';
import { PenpalYearFilter } from '../components/PenpalYearFilter';
import type { PenpalFormValues } from '../schemas/penpalFormSchema';
import { selectPenpalById, updatePenpal } from '../store/penpalsSlice';

// height: 100% keeps the boxes in a row equally tall
const boxSx = {
  height: '100%',
  p: 2,
  border: '1px solid',
  borderColor: 'primary.main',
  bgcolor: 'background.paper',
  borderRadius: 2,
} as const;

export function PenpalPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { openRecord, showMessage } = useOutletContext<AppLayoutContext>();
  // The route is /penpals/:penpalId, so it is always there
  const { penpalId = '' } = useParams();
  const penpal = useAppSelector((state) => selectPenpalById(state, penpalId));
  const letters = useAppSelector((state) =>
    selectLettersForPenpal(state, penpalId),
  );
  const years = useMemo(() => yearsOf(letters), [letters]);
  const [chosenYear, setChosenYear] = useState('');
  // Deleting the last letter of the chosen year takes that year away
  const year = years.includes(chosenYear) ? chosenYear : '';
  const shownLetters = year
    ? letters.filter((letter) => letter.date.startsWith(year))
    : letters;

  // detailId stays after closing, so the dialog keeps its content while it fades out
  const [detailId, setDetailId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailKey, setDetailKey] = useState(0);
  const openDetail = (id: string) => {
    setDetailId(id);
    setDetailKey((key) => key + 1);
    setIsDetailOpen(true);
  };

  const [isArchiving, setIsArchiving] = useState(false);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editKey, setEditKey] = useState(0);
  const openEdit = () => {
    setEditKey((key) => key + 1);
    setIsEditOpen(true);
  };

  // unwrap() rethrows the error code, so the dialog stays open and shows it
  const handleSave = async (values: PenpalFormValues) => {
    await dispatch(updatePenpal({ id: penpalId, changes: values })).unwrap();
    setIsEditOpen(false);
    showMessage(t('penpal.updated'));
  };

  const backLink = (
    <IconButton
      component={RouterLink}
      to="/penpals"
      aria-label={t('penpal.back')}
      sx={{ alignSelf: 'flex-start' }}
    >
      <ArrowLeft />
    </IconButton>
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

  const details = [
    { label: t('penpalForm.social'), value: penpal.social },
    { label: t('penpalForm.postalCode'), value: penpal.postalCode },
    { label: t('penpalForm.address'), value: penpal.address },
    { label: t('penpalForm.note'), value: penpal.note },
  ].filter(({ value }) => value);

  const { received, sent } = countByDirection(shownLetters);
  const counts = [
    { label: t('recordLetter.received'), count: received },
    { label: t('recordLetter.sent'), count: sent },
  ];

  const toggleArchived = async () => {
    const archived = !penpal.archived;
    setIsArchiving(true);
    try {
      await dispatch(
        updatePenpal({ id: penpal.id, changes: { archived } }),
      ).unwrap();
      showMessage(
        t(archived ? 'penpal.archiveDone' : 'penpal.unarchiveDone', {
          name: penpal.name,
        }),
      );
    } catch (code) {
      showMessage(t(`penpal.archiveErrors.${code as UpdateErrorCode}`));
    } finally {
      setIsArchiving(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        useFlexGap
        spacing={1}
        sx={{
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          {backLink}
          <Typography variant="h1">{penpal.name}</Typography>
        </Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Button
            variant="outlined"
            startIcon={penpal.archived ? <ArchiveRestore /> : <Archive />}
            onClick={() => void toggleArchived()}
            disabled={isArchiving}
          >
            {t(penpal.archived ? 'penpal.unarchive' : 'penpal.archive')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<UserRoundPen />}
            onClick={openEdit}
          >
            {t('penpal.edit')}
          </Button>
        </Box>
      </Stack>

      {penpal.archived && (
        <Chip
          size="small"
          label={t('penpal.archived')}
          sx={{ alignSelf: 'flex-start' }}
        />
      )}
      <Grid container spacing={1}>
        {counts.map(({ label, count }) => (
          <Grid key={label} size={{ xs: 6, md: 3 }}>
            <Stack
              sx={[boxSx, { justifyContent: 'center', alignItems: 'center' }]}
            >
              <Typography>{label}</Typography>
              <Typography sx={{ fontWeight: 'bold' }}>{count}</Typography>
            </Stack>
          </Grid>
        ))}
        <Grid size={{ xs: 12, md: 6 }}>
          <Stack component="dl" spacing={1} sx={[boxSx, { m: 0 }]}>
            {details.map(({ label, value }) => (
              <Stack direction="row" spacing={1} key={label}>
                <Typography
                  component="dt"
                  variant="body2"
                  color="text.secondary"
                  sx={{ flexShrink: 0, minWidth: '4rem' }}
                >
                  {label}
                </Typography>
                <Typography
                  component="dd"
                  sx={{
                    m: 0,
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {value}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Grid>
      </Grid>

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
        <>
          <PenpalYearFilter
            // Remounts when the years change, so a vanished year drops from the draft too
            key={years.join()}
            years={years}
            value={year}
            onChange={setChosenYear}
          />
          <LetterList
            letters={shownLetters}
            onOpen={openDetail}
            showPenpalName={false}
          />
        </>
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

      <PenpalFormDialog
        // Sibling of the detail dialog, whose key is also a counter
        key={`edit-${editKey}`}
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSave={handleSave}
        penpal={penpal}
      />
    </Stack>
  );
}
