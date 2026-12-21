import { describe, expect, it } from 'vitest';

import { penpalFormSchema, type PenpalFormValues } from './penpalFormSchema';

const valid: PenpalFormValues = {
  name: '小明',
  social: '',
  postalCode: '',
  address: '台北市中正區重慶南路一段 2 號',
  note: '',
  archived: false,
};

describe('penpalFormSchema', () => {
  it('accepts a name and an address with the other fields empty', () => {
    expect(penpalFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each(['name', 'address'] as const)('requires %s', (field) => {
    const result = penpalFormSchema.safeParse({ ...valid, [field]: '' });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([field]);
  });

  it.each(['name', 'address'] as const)(
    'treats %s with only spaces as empty',
    (field) => {
      const result = penpalFormSchema.safeParse({ ...valid, [field]: '   ' });

      expect(result.success).toBe(false);
    },
  );

  it('trims spaces around every field', () => {
    const result = penpalFormSchema.parse({
      name: ' 小明 ',
      social: ' @ming ',
      postalCode: ' 100229 ',
      address: ' 台北市 ',
      note: ' 喜歡貓 ',
      archived: false,
    });

    expect(result).toEqual({
      name: '小明',
      social: '@ming',
      postalCode: '100229',
      address: '台北市',
      note: '喜歡貓',
      archived: false,
    });
  });

  it.each(['100', '100229', '150-0001', 'SW1A 1AA'])(
    'accepts any postal code format: %s',
    (postalCode) => {
      expect(penpalFormSchema.safeParse({ ...valid, postalCode }).success).toBe(
        true,
      );
    },
  );
});
