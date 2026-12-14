import { z } from 'zod';

import { todayLocal } from '@/lib/date';
import { DIRECTIONS } from '@/storage/models';

// One row: one letter. Error messages are keys under recordLetter.errors,
// so the form can tell an empty date from a future one. The edit form in
// the letter detail dialog uses the same rules (editLetterSchema).
export const letterRowSchema = z.object({
  direction: z.enum(DIRECTIONS),
  // '' until a pen pal is picked
  penpalId: z.string().min(1, 'penpalRequired'),
  date: z.iso
    // Empty or not YYYY-MM-DD. abort: stop here, as Zod 4 would otherwise
    // still run the check below ('2026/12/13' sorts after any date)
    .date({ error: 'dateRequired', abort: true })
    // YYYY-MM-DD strings sort like dates. todayLocal() runs on each check,
    // so "today" moves on if the app stays open past midnight.
    .refine((date) => date <= todayLocal(), 'dateInFuture'),
  // Any text rather than the built-in codes: kinds the user adds come later
  type: z.string().min(1, 'typeRequired'),
});

// Fields and rules of the record letters form: one or more rows.
// The rows sit under `letters`, as useFieldArray needs a named field.
export const recordLettersSchema = z.object({
  letters: z.array(letterRowSchema).min(1),
});

// The error messages above, all keys under recordLetter.errors
export type RecordLetterErrorKey =
  'penpalRequired' | 'dateRequired' | 'dateInFuture' | 'typeRequired';

export type RecordLettersValues = z.infer<typeof recordLettersSchema>;
export type RecordLetterRow = RecordLettersValues['letters'][number];
