import { futureLocalDateKeys, localDateKey } from "./insight-time";
import type { PersonalInsightScheduleFact, ReviewWorkload } from "./personal-insights";

export function projectReviewWorkload(
  schedules: PersonalInsightScheduleFact[],
  generatedAt: Date | string,
  timeZone: string,
): ReviewWorkload {
  const now = generatedAt instanceof Date ? new Date(generatedAt) : new Date(generatedAt);
  if (Number.isNaN(now.getTime())) throw new Error("The insight instant is invalid.");
  const dates = futureLocalDateKeys(now, timeZone, 30);
  const counts = new Map(dates.map((date) => [date, 0]));
  let overdueCount = 0;
  for (const schedule of schedules) {
    const dueAt = new Date(schedule.dueAt);
    if (Number.isNaN(dueAt.getTime())) throw new Error("A scheduled due time is invalid.");
    if (dueAt.getTime() <= now.getTime()) overdueCount += 1;
    const date = localDateKey(dueAt, timeZone);
    if (counts.has(date)) counts.set(date, counts.get(date)! + 1);
  }
  const daily = dates.map((date) => ({ date, dueCount: counts.get(date)! }));
  return {
    overdueCount,
    dueTodayCount: daily[0].dueCount,
    next7DaysCount: daily.slice(0, 7).reduce((total, day) => total + day.dueCount, 0),
    next30DaysCount: daily.reduce((total, day) => total + day.dueCount, 0),
    daily,
  };
}