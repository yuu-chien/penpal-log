import { z } from 'zod';

import { letterRowSchema } from './recordLettersSchema';

// Fields and rules of the edit form in the letter detail dialog: the same
// four as recording a letter, plus the summary. The summary can be empty;
// spaces around it are dropped, so a summary of only spaces counts as none.
export const editLetterSchema = letterRowSchema.extend({
  summary: z.string().trim(),
});

export type EditLetterValues = z.infer<typeof editLetterSchema>;
