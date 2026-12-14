import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import EditRounded from '@mui/icons-material/EditRounded';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import { selectAllPenpals } from '@/features/penpals/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import type { UpdateErrorCode } from '@/storage/errors';
import {
  BUILT_IN_LETTER_TYPES,
  type Letter,
  type Penpal,
} from '@/storage/models';

import { editLetterSchema, type EditLetterValues } from './editLetterSchema';
import { LetterFields } from './LetterFields';
import { updateLetter } from './lettersSlice';
import { useLetterLabels } from './useLetterLabels';

// The edit form, filled in from the letter. A pen pal that is gone (removed
// from the sheet by hand) can't be picked, so that field starts empty.
function toFormValues(letter: Letter, penpals: Penpal[]): EditLetterValues {
  const { direction, penpalId, date, type, summary } = letter;
  const penpalExists = penpals.some((penpal) => penpal.id === penpalId);
  return {
    direction,
    penpalId: penpalExists ? penpalId : '',
    date,
    type,
    summary,
  };
}

interface LetterDetailDialogProps {
  // The letter to show. Kept while the dialog closes, so its content
  // doesn't vanish during the closing animation.
  letterId: string | null;
  open: boolean;
  onClose: () => void;
}

// One letter, opened from the list. Shows it first; the edit button turns
// the dialog into a form for it.
//
// Give it a new `key` each time it opens, so it always opens showing the
// letter rather than still editing from last time.
export function LetterDetailDialog({
  letterId,
  open,
  onClose,
}: LetterDetailDialogProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const { fullDateLabel, typeLabel, penpalName } = useLetterLabels();
  // Read from the store, so the dialog shows changes as soon as they're saved
  const letter = useAppSelector((state) =>
    letterId ? state.letters.entities[letterId] : undefined,
  );

  const [isEditing, setIsEditing] = useState(false);
  const [saveError, setSaveError] = useState<UpdateErrorCode | null>(null);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<EditLetterValues>({ resolver: zodResolver(editLetterSchema) });

  // Fill the form from the letter as it is now, then show it
  const startEditing = () => {
    if (!letter) return;
    reset(toFormValues(letter, penpals));
    setSaveError(null);
    setIsEditing(true);
  };

  // Back to showing the letter; whatever was typed is dropped
  const cancelEditing = () => setIsEditing(false);

  const save = async (changes: EditLetterValues) => {
    if (!letterId) return;
    setSaveError(null);
    try {
      await dispatch(updateLetter({ id: letterId, changes })).unwrap();
      // The store has the changes now, so the view shows them
      setIsEditing(false);
    } catch (code) {
      // Stay in the form and keep what was typed, so saving again is enough
      setSaveError(code as UpdateErrorCode);
    }
  };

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

  // Kept as a choice while editing, even though it isn't a built-in kind
  const extraType =
    letter &&
    !(BUILT_IN_LETTER_TYPES as readonly string[]).includes(letter.type)
      ? letter.type
      : undefined;

  return (
    <AppDialog
      open={open && letter !== undefined}
      onClose={onClose}
      title={
        isEditing
          ? t('letterDetail.editTitle')
          : t(
              isReceived
                ? 'letterDetail.receivedTitle'
                : 'letterDetail.sentTitle',
            )
      }
      // Only a form while editing; also keeps clicks outside from closing it
      onSubmit={isEditing ? handleSubmit(save) : undefined}
      saving={isSubmitting}
      actions={
        isEditing ? (
          <Button onClick={cancelEditing} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
        ) : (
          <Button
            variant="contained"
            startIcon={<EditRounded />}
            onClick={startEditing}
          >
            {t('letterDetail.edit')}
          </Button>
        )
      }
    >
      {isEditing ? (
        <Stack spacing={2} sx={{ pt: 1 }}>
          {saveError && (
            <Alert severity="error">
              {t(`letterDetail.saveErrors.${saveError}`)}
            </Alert>
          )}
          <LetterFields
            control={control}
            penpals={penpals}
            extraType={extraType}
          />
          <Controller
            name="summary"
            control={control}
            render={({ field: { ref, ...field } }) => (
              <TextField
                multiline
                minRows={3}
                label={t('letterDetail.summary')}
                {...field}
                inputRef={ref}
              />
            )}
          />
        </Stack>
      ) : (
        // A description list: each label (dt) names the value after it (dd)
        <Stack component="dl" spacing={2} sx={{ m: 0 }}>
          {fields.map(({ label, value }) => (
            <div key={label}>
              <Typography component="dt" variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography
                component="dd"
                // Keep the line breaks typed into a summary
                sx={{
                  m: 0,
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {value}
              </Typography>
            </div>
          ))}
        </Stack>
      )}
    </AppDialog>
  );
}
