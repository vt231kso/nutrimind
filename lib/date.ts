/**
 * Робота з календарною датою застосунку.
 * Усі дні рахуються за часовим поясом Europe/Kyiv незалежно від того,
 * в якому поясі працює сервер (на Vercel це UTC).
 */
export const APP_TIME_ZONE = "Europe/Kyiv";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Перевіряє, що рядок має формат YYYY-MM-DD і є реальною датою. */
export function isValidDateString(value: string | undefined | null): value is string {
  if (!value || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Сьогоднішня дата за Києвом у форматі YYYY-MM-DD. */
export function todayKyiv(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Зсув київського часу відносно UTC (у мс) у заданий момент. Враховує літній/зимовий час. */
function kyivOffsetMs(instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - instant.getTime();
}

/** Момент київської півночі заданої дати (як об'єкт Date в UTC). */
export function kyivMidnight(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let result = guess - kyivOffsetMs(new Date(guess));
  const corrected = guess - kyivOffsetMs(new Date(result));
  if (corrected !== result) result = corrected;
  return new Date(result);
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Межі київської доби: [start, end). Використовувати як { gte: start, lt: end }. */
export function kyivDayRange(dateStr: string): { start: Date; end: Date } {
  return { start: kyivMidnight(dateStr), end: kyivMidnight(addDays(dateStr, 1)) };
}
