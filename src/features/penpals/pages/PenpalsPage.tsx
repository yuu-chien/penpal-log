import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import {
  Button,
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { UserRoundPlus } from 'lucide-react';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { PenpalFilters } from '../components/PenpalFilters';
import { PenpalFormDialog } from '../components/PenpalFormDialog';
import type { PenpalFormValues } from '../schemas/penpalFormSchema';
import {
  matchesPenpalSearch,
  NO_PENPAL_SEARCH,
  type PenpalSearch,
} from '../store/penpalQueries';
import { addPenpal, selectAllPenpals } from '../store/penpalsSlice';

export function PenpalsPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [search, setSearch] = useState<PenpalSearch>(NO_PENPAL_SEARCH);
  const shown = penpals.filter((penpal) => matchesPenpalSearch(penpal, search));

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
        {/* The empty state has its own button */}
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

          {shown.length === 0 ? (
            <Typography color="text.secondary">
              {t('penpals.search.noMatch')}
            </Typography>
          ) : (
            <List disablePadding>
              {shown.map((penpal) => (
                <ListItem key={penpal.id} disablePadding>
                  <ListItemButton
                    component={RouterLink}
                    to={`/penpals/${penpal.id}`}
                    sx={{ px: 1, borderRadius: 1 }}
                  >
                    <ListItemText
                      primary={
                        <Stack
                          component="span"
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'center' }}
                        >
                          <span>{penpal.name}</span>
                          {penpal.archived && (
                            // The primary text is a <span>, so no <div> inside
                            <Chip
                              component="span"
                              size="small"
                              label={t('penpal.archived')}
                            />
                          )}
                        </Stack>
                      }
                      secondary={penpal.address}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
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
