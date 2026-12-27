import { z } from 'zod';

// Only the form has limits: a longer text typed into the sheet must still load
export const PENPAL_LIMITS = {
  name: 50,
  social: 100,
  postalCode: 20,
  address: 100,
  note: 100,
} as const;

// trim() before min(1), so "   " counts as empty
export const penpalFormSchema = z.object({
  name: z.string().trim().min(1).max(PENPAL_LIMITS.name),
  social: z.string().trim().max(PENPAL_LIMITS.social),
  // Any format: overseas codes differ
  postalCode: z.string().trim().max(PENPAL_LIMITS.postalCode),
  address: z.string().trim().min(1).max(PENPAL_LIMITS.address),
  note: z.string().trim().max(PENPAL_LIMITS.note),
  archived: z.boolean(),
});

export type PenpalFormValues = z.infer<typeof penpalFormSchema>;
