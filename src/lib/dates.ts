// Date helpers. All dates are plain "YYYY-MM-DD" strings in Indian Standard Time; a "night" is the date you sleep there.
const DAY = 86_400_000;

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function toUtc(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY);
}

/** Every night between check-in (included) and check-out (excluded). */
export function nightsBetween(checkIn: string, checkOut: string): string[] {
  const out: string[] = [];
  for (let t = toUtc(checkIn); t < toUtc(checkOut); t += DAY) out.push(fromUtc(t));
  return out;
}

/** Friday and Saturday nights count as weekend nights. */
export function isWeekendNight(night: string): boolean {
  const day = new Date(toUtc(night)).getUTCDay();
  return day === 5 || day === 6;
}

/** Today's date in India (UTC+5:30). */
export function todayIst(): string {
  return fromUtc(Date.now() + 5.5 * 3_600_000).slice(0, 10);
}
