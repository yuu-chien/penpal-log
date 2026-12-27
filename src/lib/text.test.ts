import { describe, expect, it } from 'vitest';

import { textLength, toSingleLine } from './text';

describe('toSingleLine', () => {
  it.each([
    ['喜歡貓\n養了兩隻', '喜歡貓 養了兩隻'],
    ['喜歡貓\r\n\r\n  養了兩隻\n', '喜歡貓 養了兩隻'],
    ['likes  cats', 'likes  cats'],
    ['', ''],
  ])('turns %j into %j', (text, expected) => {
    expect(toSingleLine(text)).toBe(expected);
  });
});

describe('textLength', () => {
  it('leaves out the spaces around the text', () => {
    expect(textLength('  小 明 ')).toBe(3);
  });
});
