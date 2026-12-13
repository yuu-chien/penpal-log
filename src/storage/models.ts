import { z } from 'zod';

// The app's data, and the rules every row read from the spreadsheet must
// pass. People can edit the spreadsheet by hand, so nothing read from it is
// trusted until it passes these.

// A cell the user left empty arrives as undefined (see parseRows)
const requiredText = z.string().trim().min(1);
const optionalText = z.string().default('');

// RAW writes store true/false as the sheet's TRUE/FALSE; an empty cell is false
const flag = z
  .enum(['TRUE', 'FALSE', 'true', 'false'])
  .optional()
  .transform((value) => value?.toUpperCase() === 'TRUE');

// UTC timestamps such as 2026-12-13T08:30:00.000Z
const timestamp = z.iso.datetime();

export const penpalSchema = z.object({
  id: requiredText,
  name: requiredText, // Recipient name, also shown across the app
  social: optionalText,
  postalCode: optionalText, // Any format: overseas codes differ
  address: requiredText,
  note: optionalText,
  archived: flag,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type Penpal = z.output<typeof penpalSchema>;

export const DIRECTIONS = ['received', 'sent'] as const;
export type Direction = (typeof DIRECTIONS)[number];

// Built-in kinds are stored as these codes and translated on screen; kinds
// the user adds in settings are stored as typed
export const BUILT_IN_LETTER_TYPES = [
  'letter',
  'postcard',
  'small_packet',
] as const;

export const letterSchema = z.object({
  id: requiredText,
  penpalId: requiredText,
  direction: z.enum(DIRECTIONS),
  type: requiredText,
  date: z.iso.date(), // Local date, YYYY-MM-DD
  summary: optionalText,
  noReplyNeeded: flag,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type Letter = z.output<typeof letterSchema>;
