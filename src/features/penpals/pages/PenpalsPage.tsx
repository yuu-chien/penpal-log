import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import {
  Button,
  Card,
  CardActionArea,
  Chip,
  Grid,
  Stack,
  Typography,
} from '@mui/material';

import { UserRoundPlus } from 'lucide-react';

import { useLetterLabels } from '@/features/letters/hooks/useLetterLabels';
import { selectLastReceivedDates } from '@/features/letters/store/lettersSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import { toSingleLine } from '@/lib/text';

import { PenpalFilters } from '../components/PenpalFilters';
import { PenpalFormDialog } from '../components/PenpalFormDialog';
import { PenpalSortMenu } from '../components/PenpalSortMenu';
import type { PenpalFormValues } from '../schemas/penpalFormSchema';
import {
  matchesPenpalSearch,
  NO_PENPAL_SEARCH,
  type PenpalSearch,
  type PenpalSort,
  sortPenpals,
} from '../store/penpalQueries';
import { addPenpal, selectAllPenpals } from '../store/penpalsSlice';

export function PenpalsPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const lastReceived = useAppSelector(selectLastReceivedDates);
  const { fullDateLabel } = useLetterLabels();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [search, setSearch] = useState<PenpalSearch>(NO_PENPAL_SEARCH);
  const [sort, setSort] = useState<PenpalSort>('lastReceived');
  const shown = sortPenpals(
    penpals.filter((penpal) => matchesPenpalSearch(penpal, search)),
    sort,
    lastReceived,
  );

  const openForm = () => setIsFormOpen(true);

  // unwrap() rethrows the error code, so the dialog stays open and shows it
  const handleSave = async (values: PenpalFormValues) => {
    await dispatch(addPenpal(values)).unwrap();
    setIsFormOpen(false);
  };

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Typography variant="h1">{t('penpals.title')}</Typography>
        {penpals.length > 0 && (
          <Button
            variant="contained"
            startIcon={<UserRoundPlus />}
            onClick={openForm}
            aria-label={t('penpals.add')}
          >
            {t('penpals.addShort')}
          </Button>
        )}
      </Stack>

      {penpals.length === 0 ? (
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t('penpals.empty')}</Typography>
          <Button
            variant="contained"
            startIcon={<UserRoundPlus />}
            onClick={openForm}
          >
            {t('penpals.addFirst')}
          </Button>
        </Stack>
      ) : (
        <>
          <PenpalFilters value={search} onChange={setSearch} />
          <PenpalSortMenu value={sort} onChange={setSort} />
          {shown.length === 0 ? (
            <Typography color="text.secondary">
              {t('penpals.search.noMatch')}
            </Typography>
          ) : (
            <Grid
              container
              component="ul"
              spacing={2}
              sx={{ listStyle: 'none', m: 0, p: 0 }}
            >
              {shown.map((penpal) => {
                const lastDate = lastReceived.get(penpal.id);
                const details = [
                  {
                    label: t('penpals.lastReceived'),
                    value: lastDate && fullDateLabel(lastDate),
                  },
                  {
                    label: t('penpalForm.postalCode'),
                    value: penpal.postalCode,
                  },
                  { label: t('penpalForm.address'), value: penpal.address },
                  {
                    label: t('penpalForm.note'),
                    value: toSingleLine(penpal.note),
                  },
                ].filter(({ value }) => value);

                return (
                  <Grid
                    component="li"
                    size={{ xs: 12, sm: 6, md: 4 }}
                    key={penpal.id}
                  >
                    <Card
                      variant="outlined"
                      sx={[
                        { height: '100%' },
                        penpal.archived && {
                          bgcolor: 'action.hover',
                          borderStyle: 'dashed',
                          borderColor: 'text.disabled',
                        },
                      ]}
                    >
                      <CardActionArea
                        component={RouterLink}
                        to={`/penpals/${penpal.id}`}
                        sx={{ height: '100%', p: 2 }}
                      >
                        <Stack spacing={1}>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ alignItems: 'center' }}
                          >
                            <Typography sx={{ fontWeight: 'bold' }}>
                              {penpal.name}
                            </Typography>
                            {penpal.archived && (
                              <Chip size="small" label={t('penpal.archived')} />
                            )}
                          </Stack>
                          <Stack component="dl" spacing={0.5} sx={{ m: 0 }}>
                            {details.map(({ label, value }) => (
                              <Stack key={label} direction="row" spacing={2}>
                                <Typography
                                  component="dt"
                                  variant="body2"
                                  sx={{
                                    color: 'text.secondary',
                                    flexShrink: 0,
                                    minWidth: '4rem',
                                  }}
                                >
                                  {label}
                                </Typography>
                                <Typography
                                  component="dd"
                                  variant="body2"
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
                        </Stack>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </>
      )}

      <PenpalFormDialog
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSave}
      />
    </Stack>
  );
}
