import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useParams } from 'react-router';

import {
  Alert,
  Button,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailPen, MailX } from 'lucide-react';

import { AppDialog } from '@/components/AppDialog';
import { selectAllPenpals } from '@/features/penpals/store/penpalsSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';
import type { StorageErrorCode, UpdateErrorCode } from '@/storage/errors';
import {
  BUILT_IN_LETTER_TYPES,
  type Letter,
  type Penpal,
} from '@/storage/models';

import { useLetterLabels } from '../hooks/useLetterLabels';
import {
  editLetterSchema,
  type EditLetterValues,
} from '../schemas/editLetterSchema';
import { deleteLetter, updateLetter } from '../store/lettersSlice';

import { LetterFields } from './LetterFields';

// A pen pal removed from the sheet by hand can't be picked, so that field starts empty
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
  // Keep it after closing, so the content doesn't vanish during the closing animation
  letterId: string | null;
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

// Give it a new `key` on each opening, so it never opens still editing or still asking
export function LetterDetailDialog({
  letterId,
  open,
  onClose,
  onDeleted,
}: LetterDetailDialogProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const allPenpals = useAppSelector(selectAllPenpals);
  const { fullDateLabel, typeLabel, penpalName } = useLetterLabels();
  const storedLetter = useAppSelector((state) =>
    letterId ? state.letters.entities[letterId] : undefined,
  );
  // A deleted letter leaves the store while the dialog is still fading out.
  // Setting state during render is React's suggested way to track it.
  const [lastLetter, setLastLetter] = useState(storedLetter);
  if (storedLetter && storedLetter !== lastLetter) setLastLetter(storedLetter);
  const letter = storedLetter ?? lastLetter;
  // Keep the letter's own pen pal even if archived, or the field would start empty
  const penpals = allPenpals.filter(
    (penpal) => !penpal.archived || penpal.id === letter?.penpalId,
  );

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

  const startEditing = () => {
    if (!letter) return;
    reset(toFormValues(letter, penpals));
    setSaveError(null);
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
      // Stays in the "confirm" state, so one more press retries
      setDeleteError(code as StorageErrorCode);
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelEditing = () => setIsEditing(false);

  const save = async (changes: EditLetterValues) => {
    if (!letterId) return;
    setSaveError(null);
    try {
      await dispatch(updateLetter({ id: letterId, changes })).unwrap();
      setIsEditing(false);
    } catch (code) {
      setSaveError(code as UpdateErrorCode);
    }
  };

  // Set on a pen pal's page, where a link to that same page would do nothing
  const { penpalId: currentPenpalId } = useParams();
  const canOpenPenpal =
    letter !== undefined &&
    letter.penpalId !== currentPenpalId &&
    allPenpals.some((penpal) => penpal.id === letter.penpalId);

  const isReceived = letter?.direction === 'received';

  const fields = letter
    ? [
        {
          label: t(
            isReceived ? 'recordLetter.sender' : 'recordLetter.recipient',
          ),
          value: canOpenPenpal ? (
            // From one pen pal's page to another's, the page stays mounted: close by hand
            <Link
              component={RouterLink}
              to={`/penpals/${letter.penpalId}`}
              onClick={onClose}
            >
              {penpalName(letter)}
            </Link>
          ) : (
            penpalName(letter)
          ),
        },
        { label: t('recordLetter.date'), value: fullDateLabel(letter.date) },
        { label: t('recordLetter.type'), value: typeLabel(letter.type) },
        ...(letter.summary
          ? [{ label: t('letterDetail.summary'), value: letter.summary }]
          : []),
      ]
    : [];

  // A hand-typed kind stays selectable, so editing doesn't lose it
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
      // A form only while editing, which also stops outside clicks from closing it
      onSubmit={isEditing ? handleSubmit(save) : undefined}
      saving={isSubmitting}
      actions={
        isEditing && (
          <Button onClick={cancelEditing} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
        )
      }
    >
      {isEditing ? (
        <Stack spacing={2}>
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
          <Stack
            spacing={1}
            direction="row"
            sx={{ justifyContent: 'flex-end' }}
          >
            <Button
              color="error"
              variant={isConfirmingDelete ? 'contained' : 'text'}
              startIcon={<MailX />}
              onClick={() => void handleDelete()}
              loading={isDeleting}
            >
              {isConfirmingDelete
                ? t('letterDetail.confirmDelete')
                : t('letterDetail.delete')}
            </Button>
            <Button
              variant="contained"
              startIcon={<MailPen />}
              onClick={startEditing}
              disabled={isDeleting}
            >
              {t('letterDetail.edit')}
            </Button>
          </Stack>
          {deleteError && (
            <Alert severity="error">
              {t(`letterDetail.deleteErrors.${deleteError}`)}
            </Alert>
          )}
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
