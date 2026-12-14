import { AuthError } from '@/auth/googleAuth';

import { GoogleApiError } from './googleApi';

// Why loading or saving failed, as a code the UI turns into a message:
// - notSignedIn: the sign-in expired; sign in again, then retry
// - network: Google could not be reached
// - unknown: anything else, e.g. Google answered with an error
export type StorageErrorCode = 'notSignedIn' | 'network' | 'unknown';

export function toStorageErrorCode(error: unknown): StorageErrorCode {
  if (error instanceof AuthError && error.code === 'notSignedIn') {
    return 'notSignedIn';
  }
  if (error instanceof GoogleApiError && error.status === 0) return 'network';
  return 'unknown';
}

// The item to change is not in the storage any more, e.g. its row was
// deleted in the spreadsheet by hand
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

// Changing an existing item can also fail with notFound. Kept apart from
// StorageErrorCode, so screens that only load or add need no message for it.
export type UpdateErrorCode = StorageErrorCode | 'notFound';

export function toUpdateErrorCode(error: unknown): UpdateErrorCode {
  return error instanceof NotFoundError
    ? 'notFound'
    : toStorageErrorCode(error);
}
