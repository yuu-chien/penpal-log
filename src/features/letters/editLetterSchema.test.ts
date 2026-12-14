import { describe, expect, it } from 'vitest';

import { editLetterSchema } from './editLetterSchema';

const valid = {
  direction: 'received',
  penpalId: 'p1',
  date: '2026-12-01',
  type: 'letter',
  summary: '',
} as const;

describe('editLetterSchema', () => {
  it('accepts an empty summary', () => {
    expect(editLetterSchema.parse(valid)).toEqual(valid);
  });

  it('drops spaces around the summary, keeping line breaks inside it', () => {
    expect(
      editLetterSchema.parse({ ...valid, summary: '  聊到貓\n還有冬天 \n' })
        .summary,
    ).toBe('聊到貓\n還有冬天');
  });

  it('checks the other fields with the record form rules', () => {
    const result = editLetterSchema.safeParse({
      ...valid,
      penpalId: '',
      date: '2999-01-01',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'penpalRequired',
      'dateInFuture',
    ]);
  });
});
