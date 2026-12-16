import { afterEach, describe, expect, it, vi } from 'vitest';

import { monthName, todayLocal, toLocalDate, weekdayShort } from './date';

describe('weekdayShort', () => {
  it('gives the short English weekday in capitals', () => {
    // 2026-12-14 is a Monday
    expect(weekdayShort('2026-12-14')).toBe('MON');
    expect(weekdayShort('2026-12-20')).toBe('SUN');
  });
});

describe('monthName', () => {
  it('names the month in the given language', () => {
    expect(monthName('2026-12-13', 'en', 'short')).toBe('Dec');
    expect(monthName('2026-12-13', 'en', 'long')).toBe('December');
  });

  it('keeps the month at its first and last days', () => {
    expect(monthName('2026-01-01', 'en', 'long')).toBe('January');
    expect(monthName('2026-12-31', 'en', 'long')).toBe('December');
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('toLocalDate', () => {
  // new Date(year, monthIndex, day, hour) builds a local time
  it('formats the local date as YYYY-MM-DD', () => {
    expect(toLocalDate(new Date(2026, 11, 13, 15, 0))).toBe('2026-12-13');
  });

  it('pads single-digit months and days', () => {
    expect(toLocalDate(new Date(2027, 0, 5, 12, 0))).toBe('2027-01-05');
  });

  it('keeps the local date just after midnight and just before it', () => {
    expect(toLocalDate(new Date(2026, 11, 13, 0, 1))).toBe('2026-12-13');
    expect(toLocalDate(new Date(2026, 11, 13, 23, 59))).toBe('2026-12-13');
  });
});

describe('todayLocal', () => {
  it('is the local date of now', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 7:30 in the morning, local time: toISOString() would give the
    // previous day in time zones ahead of UTC, such as Taiwan's
    vi.setSystemTime(new Date(2026, 11, 13, 7, 30));

    expect(todayLocal()).toBe('2026-12-13');
  });
});
