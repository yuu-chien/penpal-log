import { z } from 'zod';

// Fields and rules of the add / edit pen pal form.
// trim() comes before min(1): checks run in order, so "   " counts as empty.
export const penpalFormSchema = z.object({
  name: z.string().trim().min(1),
  social: z.string().trim(),
  postalCode: z.string().trim(), // Any format: overseas codes differ
  address: z.string().trim().min(1),
  note: z.string().trim(),
});

export type PenpalFormValues = z.infer<typeof penpalFormSchema>;
