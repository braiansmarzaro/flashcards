import { localDateKey, trailingLocalDateKeys } from "./insight-time";
import type { DailyRetention, PersonalInsightRatingFact, RetentionInsights, RetentionMeasure } from "./personal-insights";

function measure(events: PersonalInsightRatingFact[]): RetentionMeasure {
  const attemptCount = events.length;
  const successfulCount = events.filter((event) => event.rating === "good" || event.rating === "easy").length;
  return { successfulCount, attemptCount, rate: attemptCount === 0 ? null : successfulCount / attemptCount };
}

export function projectRetentionInsights(
  ratingEvents: PersonalInsightRatingFact[],
  generatedAt: Date | string,
  timeZone: string,
): RetentionInsights {
  const dates = trailingLocalDateKeys(generatedAt, timeZone, 30);
  const eventsByDate = new Map(dates.map((date) => [date, [] as PersonalInsightRatingFact[]]));
  for (const event of ratingEvents) {
    if (event.reversedAt) continue;
    const date = localDateKey(event.committedAt, timeZone);
    eventsByDate.get(date)?.push(event);
  }
  const daily: DailyRetention[] = dates.map((date) => ({ date, ...measure(eventsByDate.get(date)!) }));
  const summarize = (days: number) => measure(daily.slice(-days).flatMap((day) => eventsByDate.get(day.date)!));
  return { last7Days: summarize(7), last30Days: summarize(30), daily };
}