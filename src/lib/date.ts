// Dates as the user sees them, in their own time zone.
//
// Not toISOString(): that gives the UTC date, which in Taiwan (UTC+8) is
// still yesterday until 8 in the morning.

// The local date of `now` as YYYY-MM-DD, the format letters store
export function toLocalDate(now: Date): string {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Today's local date as YYYY-MM-DD
export function todayLocal(): string {
  return toLocalDate(new Date());
}
