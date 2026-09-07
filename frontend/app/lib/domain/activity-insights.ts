import { localDateKey, trailingLocalDateKeys } from "./insight-time";
import type {
  ActivityInsights,
  ActivitySummary,
  DailyActivity,
  PersonalInsightRatingFact,
} from "./personal-insights";

function summarize(daily: DailyActivity[], days: 7 | 30): ActivitySummary {
  const selected = daily.slice(-days);
  return {
    days,
    reviewCount: selected.reduce((total, item) => total + item.reviewCount, 0),
    activeDayCount: selected.filter((item) => item.reviewCount > 0).length,
  };
}

export function projectActivityInsights(
  ratingEvents: PersonalInsightRatingFact[],
  generatedAt: Date | string,
  timeZone: string,
): ActivityInsights {
  const dates = trailingLocalDateKeys(generatedAt, timeZone, 30);
  const counts = new Map(dates.map((date) => [date, 0]));
  for (const event of ratingEvents) {
    if (event.reversedAt) continue;
    const date = localDateKey(event.committedAt, timeZone);
    if (counts.has(date)) counts.set(date, counts.get(date)! + 1);
  }
  const daily = dates.map((date) => ({ date, reviewCount: counts.get(date)! }));
  return {
    last7Days: summarize(daily, 7),
    last30Days: summarize(daily, 30),
    daily,
  };
}