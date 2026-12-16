import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { UserRoundPlus } from 'lucide-react';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { PenpalFormDialog } from '../components/PenpalFormDialog';
import type { PenpalFormValues } from '../schemas/penpalFormSchema';
import { addPenpal, selectAllPenpals } from '../store/penpalsSlice';

export function PenpalsPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const [isFormOpen, setIsFormOpen] = useState(false);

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
        <List disablePadding>
          {penpals.map((penpal) => (
            <ListItem key={penpal.id} disablePadding>
              <ListItemButton
                component={RouterLink}
                to={`/penpals/${penpal.id}`}
                sx={{ px: 1, borderRadius: 1 }}
              >
                <ListItemText
                  primary={penpal.name}
                  secondary={penpal.address}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}

      <PenpalFormDialog
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSave}
      />
    </Stack>
  );
}
