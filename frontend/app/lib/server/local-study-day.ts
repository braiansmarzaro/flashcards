export function validateTimeZone(timeZone: string): string {
  const candidate = timeZone.trim();
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format(0);
  } catch {
    throw new Error("The time zone is invalid.");
  }
  return candidate;
}

export function localStudyDate(instant: Date, timeZone: string): string {
  if (Number.isNaN(instant.getTime())) throw new Error("The study instant is invalid.");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: validateTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  const year = value("year");
  const month = value("month");
  const day = value("day");
  if (!year || !month || !day) throw new Error("The local study date is unavailable.");
  return `${year}-${month}-${day}`;
}