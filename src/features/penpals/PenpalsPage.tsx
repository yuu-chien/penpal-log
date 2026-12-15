import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { PenpalFormDialog } from './PenpalFormDialog';
import type { PenpalFormValues } from './penpalFormSchema';
import { addPenpal, selectAllPenpals } from './penpalsSlice';

export function PenpalsPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const openForm = () => setIsFormOpen(true);

  // Close only once the spreadsheet has it. If saving fails, unwrap()
  // throws the error code, the dialog stays open and shows why.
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
        {/* With no pen pals yet, the empty state below has the button */}
        {penpals.length > 0 && (
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={openForm}
          >
            {t('penpals.add')}
          </Button>
        )}
      </Stack>

      {penpals.length === 0 ? (
        // Empty state: one line on what to do, and a button to do it
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t('penpals.empty')}</Typography>
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={openForm}
          >
            {t('penpals.addFirst')}
          </Button>
        </Stack>
      ) : (
        <List disablePadding>
          {penpals.map((penpal) => (
            // The whole row is a link to the pen pal's page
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
