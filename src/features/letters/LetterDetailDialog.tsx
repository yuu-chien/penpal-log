import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

import { AppDialog } from '@/components/AppDialog';
import { useAppSelector } from '@/hooks/storeHooks';

import { useLetterLabels } from './useLetterLabels';

interface LetterDetailDialogProps {
  // The letter to show. Kept while the dialog closes, so its content
  // doesn't vanish during the closing animation.
  letterId: string | null;
  open: boolean;
  onClose: () => void;
}

// One letter, opened from the list. Shows it first; editing and deleting
// come from buttons here.
export function LetterDetailDialog({
  letterId,
  open,
  onClose,
}: LetterDetailDialogProps) {
  const { t } = useTranslation();
  const { fullDateLabel, typeLabel, penpalName } = useLetterLabels();
  // Read from the store, so the dialog shows changes as soon as they're saved
  const letter = useAppSelector((state) =>
    letterId ? state.letters.entities[letterId] : undefined,
  );

  const isReceived = letter?.direction === 'received';

  // Label and value pairs, in reading order. No summary, no row: an empty
  // line would only add noise.
  const fields = letter
    ? [
        {
          label: t(
            isReceived ? 'recordLetter.sender' : 'recordLetter.recipient',
          ),
          value: penpalName(letter),
        },
        { label: t('recordLetter.date'), value: fullDateLabel(letter.date) },
        { label: t('recordLetter.type'), value: typeLabel(letter.type) },
        ...(letter.summary
          ? [{ label: t('letterDetail.summary'), value: letter.summary }]
          : []),
      ]
    : [];

  return (
    <AppDialog
      open={open && letter !== undefined}
      onClose={onClose}
      title={t(
        isReceived ? 'letterDetail.receivedTitle' : 'letterDetail.sentTitle',
      )}
    >
      {/* A description list: each label (dt) names the value after it (dd) */}
      <Stack component="dl" spacing={2} sx={{ m: 0 }}>
        {fields.map(({ label, value }) => (
          <div key={label}>
            <Typography component="dt" variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography
              component="dd"
              // Keep the line breaks typed into a summary
              sx={{ m: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              {value}
            </Typography>
          </div>
        ))}
      </Stack>
    </AppDialog>
  );
}
