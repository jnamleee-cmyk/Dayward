// Not toISOString(), which would shift the date to UTC.
export function toLocalDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isLocalDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return toLocalDate(date) === value;
}

function parts(date: string): [year: number, month: number, day: number] {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return [year, month, day];
}

// Date-only math runs in UTC so daylight saving changes cannot shift the day.
function fromUtc(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

export function earlierOf(a: string, b: string): string {
  return a < b ? a : b;
}

export function laterOf(a: string, b: string): string {
  return a > b ? a : b;
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = parts(date);
  return fromUtc(year, month, day + days);
}

/** Clamps to the end of the month: Jan 31 plus one month is Feb 28. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = parts(date);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return fromUtc(year, month + months, Math.min(day, lastDay));
}

/** Accepts any date in the month. Day 31 means the last day. */
export function dateInMonth(date: string, dayOfMonth: number): string {
  const [year, month] = parts(date);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return fromUtc(year, month, Math.min(dayOfMonth, lastDay));
}

/** 0 is Sunday, 6 is Saturday. */
export function dayOfWeek(date: string): number {
  return new Date(Date.parse(date)).getUTCDay();
}

export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/** Local time on that day, midnight by default. */
export function toDate(date: string, hour = 0): Date {
  const [year, month, day] = parts(date);
  return new Date(year, month - 1, day, hour);
}

export function formatDate(date: string): string {
  return toDate(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateRange(from: string, to: string): string {
  const start = toDate(from).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${start} – ${formatDate(to)}`;
}

export function formatMonth(date: string): string {
  return toDate(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
