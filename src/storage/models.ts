import { z } from 'zod';

// The spreadsheet can be edited by hand, so every row read is validated

// Empty cells arrive as undefined (see parseRows)
const requiredText = z.string().trim().min(1);
const optionalText = z.string().default('');

// RAW writes store true/false as the sheet's TRUE/FALSE; an empty cell is false
const flag = z
  .enum(['TRUE', 'FALSE', 'true', 'false'])
  .optional()
  .transform((value) => value?.toUpperCase() === 'TRUE');

const timestamp = z.iso.datetime();

export const penpalSchema = z.object({
  id: requiredText,
  name: requiredText,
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

// Stored as codes and translated on screen; custom kinds are stored as typed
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
  date: z.iso.date(), // Local date, not UTC
  summary: optionalText,
  note: optionalText,
  noReplyNeeded: flag,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type Letter = z.output<typeof letterSchema>;
