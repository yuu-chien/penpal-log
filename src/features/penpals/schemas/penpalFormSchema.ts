import { z } from 'zod';

// trim() before min(1), so "   " counts as empty
export const penpalFormSchema = z.object({
  name: z.string().trim().min(1),
  social: z.string().trim(),
  postalCode: z.string().trim(), // Any format: overseas codes differ
  address: z.string().trim().min(1),
  note: z.string().trim(),
  archived: z.boolean(),
});

export type PenpalFormValues = z.infer<typeof penpalFormSchema>;
