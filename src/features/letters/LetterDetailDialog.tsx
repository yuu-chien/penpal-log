import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';

import { AppDialog } from '@/components/AppDialog';
import { selectAllPenpals } from '@/features/penpals/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import type { StorageErrorCode, UpdateErrorCode } from '@/storage/errors';
import {
  BUILT_IN_LETTER_TYPES,
  type Letter,
  type Penpal,
} from '@/storage/models';

import { editLetterSchema, type EditLetterValues } from './editLetterSchema';
import { LetterFields } from './LetterFields';
import { deleteLetter, updateLetter } from './lettersSlice';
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
  // Called once the letter is deleted; close the dialog then
  onDeleted: () => void;
}

// One letter, opened from the list. Shows it first; the edit button turns
// the dialog into a form for it, and the delete button deletes it after
// asking once more.
//
// Give it a new `key` each time it opens, so it always opens showing the
// letter rather than still editing, or still asking, from last time.
export function LetterDetailDialog({
  letterId,
  open,
  onClose,
  onDeleted,
}: LetterDetailDialogProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const penpals = useAppSelector(selectAllPenpals);
  const { fullDateLabel, typeLabel, penpalName } = useLetterLabels();
  // Read from the store, so the dialog shows changes as soon as they're saved
  const storedLetter = useAppSelector((state) =>
    letterId ? state.letters.entities[letterId] : undefined,
  );
  // Once deleted, the letter leaves the store while the dialog is still
  // fading out: keep showing it as it was until then. (Updating state while
  // rendering is how React suggests following a value like this.)
  const [lastLetter, setLastLetter] = useState(storedLetter);
  if (storedLetter && storedLetter !== lastLetter) setLastLetter(storedLetter);
  const letter = storedLetter ?? lastLetter;

  // Deleting takes two presses: the first only asks "Delete for good?"
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<StorageErrorCode | null>(null);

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
    // Coming back from editing, the delete button asks from the start again
    setIsConfirmingDelete(false);
    setDeleteError(null);
    setIsEditing(true);
  };

  const handleDelete = async () => {
    if (!letterId) return;
    if (!isConfirmingDelete) {
      setIsConfirmingDelete(true);
      return;
    }
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await dispatch(deleteLetter(letterId)).unwrap();
      onDeleted();
    } catch (code) {
      // Still asking, so pressing once more tries again
      setDeleteError(code as StorageErrorCode);
    } finally {
      setIsDeleting(false);
    }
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
          <>
            {/* On the far left, away from the edit button */}
            <Button
              color="error"
              variant={isConfirmingDelete ? 'contained' : 'text'}
              startIcon={<DeleteOutlineRounded />}
              onClick={() => void handleDelete()}
              loading={isDeleting}
              sx={{ mr: 'auto' }}
            >
              {isConfirmingDelete
                ? t('letterDetail.confirmDelete')
                : t('letterDetail.delete')}
            </Button>
            <Button
              variant="contained"
              startIcon={<EditRounded />}
              onClick={startEditing}
              disabled={isDeleting}
            >
              {t('letterDetail.edit')}
            </Button>
          </>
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
        <Stack spacing={2}>
          {deleteError && (
            <Alert severity="error">
              {t(`letterDetail.deleteErrors.${deleteError}`)}
            </Alert>
          )}
          {/* A description list: each label (dt) names the value after it (dd) */}
          <Stack component="dl" spacing={2} sx={{ m: 0 }}>
            {fields.map(({ label, value }) => (
              <div key={label}>
                <Typography
                  component="dt"
                  variant="body2"
                  color="text.secondary"
                >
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
        </Stack>
      )}
    </AppDialog>
  );
}
