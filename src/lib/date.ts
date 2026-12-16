// Not toISOString(): that gives the UTC date, which in Taiwan (UTC+8) is
// still yesterday until 8 in the morning.

export function toLocalDate(now: Date): string {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayLocal(): string {
  return toLocalDate(new Date());
}

export function monthName(
  date: string,
  locale: string,
  width: 'short' | 'long',
): string {
  // UTC both ways, so the user's time zone can't shift the month
  return new Intl.DateTimeFormat(locale, {
    month: width,
    timeZone: 'UTC',
  }).format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`));
}

// Always English (MON, TUE…), whatever the app's language: it's part of the design
export function weekdayShort(date: string): string {
  // UTC both ways, so the user's time zone can't shift the day
  return new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
    .toUpperCase();
}
