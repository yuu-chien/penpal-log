import { AuthError } from '@/auth/googleAuth';

import { GoogleApiError } from './googleApi';

export type StorageErrorCode = 'notSignedIn' | 'network' | 'unknown';

export function toStorageErrorCode(error: unknown): StorageErrorCode {
  if (error instanceof AuthError && error.code === 'notSignedIn') {
    return 'notSignedIn';
  }
  if (error instanceof GoogleApiError && error.status === 0) return 'network';
  return 'unknown';
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

// Kept apart from StorageErrorCode, so screens that only load or add need no
// translation for notFound
export type UpdateErrorCode = StorageErrorCode | 'notFound';

export function toUpdateErrorCode(error: unknown): UpdateErrorCode {
  return error instanceof NotFoundError
    ? 'notFound'
    : toStorageErrorCode(error);
}
