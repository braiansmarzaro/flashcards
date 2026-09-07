const LOCAL_DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function validInstant(value: Date | string): Date {
  const instant = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(instant.getTime())) throw new Error("The insight instant is invalid.");
  return instant;
}

export function validateInsightTimeZone(timeZone: string): string {
  const candidate = timeZone.trim();
  if (candidate.length === 0) throw new Error("The time zone is invalid.");
  try {
    if (!dateFormatters.has(candidate)) {
      dateFormatters.set(candidate, new Intl.DateTimeFormat("en-US", {
        timeZone: candidate,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }));
    }
  } catch {
    throw new Error("The time zone is invalid.");
  }
  return candidate;
}

export function localDateKey(value: Date | string, timeZone: string): string {
  const validatedTimeZone = validateInsightTimeZone(timeZone);
  const parts = dateFormatters.get(validatedTimeZone)!.formatToParts(validInstant(value));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");
  if (!year || !month || !day) throw new Error("The local insight date is unavailable.");
  return `${year}-${month}-${day}`;
}

export function shiftLocalDateKey(dateKey: string, days: number): string {
  const match = LOCAL_DATE_KEY.exec(dateKey);
  if (!match || !Number.isInteger(days)) throw new Error("The local insight date is invalid.");
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.toISOString().slice(0, 10) !== dateKey) throw new Error("The local insight date is invalid.");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function localDateKeys(value: Date | string, timeZone: string, days: number, startOffset: number): string[] {
  if (!Number.isInteger(days) || days < 1) throw new Error("The insight window length is invalid.");
  const today = localDateKey(value, timeZone);
  return Array.from({ length: days }, (_, index) => shiftLocalDateKey(today, startOffset + index));
}

export function trailingLocalDateKeys(value: Date | string, timeZone: string, days: number): string[] {
  return localDateKeys(value, timeZone, days, 1 - days);
}

export function futureLocalDateKeys(value: Date | string, timeZone: string, days: number): string[] {
  return localDateKeys(value, timeZone, days, 0);
}