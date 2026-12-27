import { z } from 'zod';

import { todayLocal } from '@/lib/date';
import { DIRECTIONS } from '@/storage/models';

export const LETTER_LIMITS = { summary: 100, note: 500 } as const;

export const letterRowSchema = z.object({
  direction: z.enum(DIRECTIONS),
  penpalId: z.string().min(1, 'penpalRequired'),
  date: z.iso
    // abort: otherwise Zod 4 still runs the refine ('2026/12/13' sorts after any date)
    .date({ error: 'dateRequired', abort: true })
    // Called on each check, so "today" moves on if the app stays open past midnight
    .refine((date) => date <= todayLocal(), 'dateInFuture'),
  // Any text, not just the built-in codes: custom kinds come later
  type: z.string().min(1, 'typeRequired'),
  summary: z.string().trim().max(LETTER_LIMITS.summary),
  note: z.string().trim().max(LETTER_LIMITS.note),
});

// useFieldArray needs the rows under a named field
export const recordLettersSchema = z.object({
  letters: z.array(letterRowSchema).min(1),
});

export type RecordLetterErrorKey =
  'penpalRequired' | 'dateRequired' | 'dateInFuture' | 'typeRequired';

export type RecordLettersValues = z.infer<typeof recordLettersSchema>;
export type RecordLetterRow = RecordLettersValues['letters'][number];
