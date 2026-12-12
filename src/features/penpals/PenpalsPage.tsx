import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import AddRounded from '@mui/icons-material/AddRounded';
import {
  Button,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { PenpalFormDialog } from './PenpalFormDialog';
import type { PenpalFormValues } from './penpalFormSchema';

// TODO: replace with the Penpal type from the data layer
type Penpal = PenpalFormValues & { id: string };

export function PenpalsPage() {
  const { t } = useTranslation();
  // TODO: keep pen pals in the spreadsheet once the data layer exists.
  // Until then they only live in this state and are gone after a reload.
  const [penpals, setPenpals] = useState<Penpal[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const openForm = () => setIsFormOpen(true);

  const handleSave = (values: PenpalFormValues) => {
    // A new array, not push(): React only re-renders when the state changes
    setPenpals((prev) => [...prev, { id: crypto.randomUUID(), ...values }]);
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
        <>
          <Typography variant="body2" color="text.secondary">
            {t('penpals.notSaved')}
          </Typography>
          <List disablePadding>
            {penpals.map((penpal) => (
              <ListItem key={penpal.id} disableGutters>
                <ListItemText
                  primary={penpal.name}
                  secondary={penpal.address}
                />
              </ListItem>
            ))}
          </List>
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
