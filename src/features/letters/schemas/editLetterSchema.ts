import { z } from 'zod';

import { letterRowSchema } from './recordLettersSchema';

export const editLetterSchema = letterRowSchema.extend({
  summary: z.string().trim(),
});

export type EditLetterValues = z.infer<typeof editLetterSchema>;
