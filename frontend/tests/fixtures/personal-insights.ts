import type { Rating } from "@/app/lib/domain/types";
import type { PersonalInsightsSnapshot } from "@/app/lib/domain/personal-insights";
import { createFixedStudyRuntime } from "./study-runtime";

export const INSIGHT_NOW = "2026-09-04T12:00:00.000Z";
export const INSIGHT_TIME_ZONE = "America/Sao_Paulo";

export interface InsightRatingFactFixture {
  id: string;
  cardId: string;
  rating: Rating;
  committedAt: string;
  reversedAt: string | null;
}

export interface InsightCardFactFixture {
  cardId: string;
  prompt: string;
}

export interface InsightScheduleFactFixture {
  cardId: string;
  dueAt: string;
}

export function makeInsightRatingFact(
  overrides: Partial<InsightRatingFactFixture> = {},
): InsightRatingFactFixture {
  return {
    id: "10000000-0000-4000-8000-000000000001",
    cardId: "00000000-0000-4000-8000-000000000001",
    rating: "good",
    committedAt: INSIGHT_NOW,
    reversedAt: null,
    ...overrides,
  };
}

export function makeReversedInsightRatingFact(
  overrides: Partial<InsightRatingFactFixture> = {},
): InsightRatingFactFixture {
  return makeInsightRatingFact({
    id: "10000000-0000-4000-8000-000000000002",
    reversedAt: "2026-09-04T12:00:01.000Z",
    ...overrides,
  });
}

export function makeInsightCardFact(
  overrides: Partial<InsightCardFactFixture> = {},
): InsightCardFactFixture {
  return {
    cardId: "00000000-0000-4000-8000-000000000001",
    prompt: "Question",
    ...overrides,
  };
}

export function makeInsightScheduleFact(
  overrides: Partial<InsightScheduleFactFixture> = {},
): InsightScheduleFactFixture {
  return {
    cardId: "00000000-0000-4000-8000-000000000001",
    dueAt: INSIGHT_NOW,
    ...overrides,
  };
}

export function createInsightRuntime(initialTime = INSIGHT_NOW) {
  return createFixedStudyRuntime(initialTime);
}

export function makePersonalInsightsSnapshot(
  overrides: Partial<PersonalInsightsSnapshot> = {},
): PersonalInsightsSnapshot {
  const trailingDates = Array.from({ length: 30 }, (_, index) => {
    const date = new Date("2026-08-06T12:00:00.000Z");
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
  const futureDates = Array.from({ length: 30 }, (_, index) => {
    const date = new Date("2026-09-04T12:00:00.000Z");
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
  return {
    generatedAt: INSIGHT_NOW,
    timeZone: "UTC",
    activity: {
      last7Days: { days: 7, reviewCount: 4, activeDayCount: 2 },
      last30Days: { days: 30, reviewCount: 12, activeDayCount: 6 },
      daily: trailingDates.map((date, index) => ({ date, reviewCount: index === 29 ? 4 : 0 })),
    },
    retention: {
      last7Days: { successfulCount: 3, attemptCount: 4, rate: 0.75 },
      last30Days: { successfulCount: 9, attemptCount: 12, rate: 0.75 },
      daily: trailingDates.map((date, index) => ({
        date,
        successfulCount: index === 29 ? 3 : 0,
        attemptCount: index === 29 ? 4 : 0,
        rate: index === 29 ? 0.75 : null,
      })),
    },
    difficultCards: [{
      cardId: "00000000-0000-4000-8000-000000000001",
      prompt: "serendipity",
      attemptCount: 5,
      hardCount: 3,
      hardRate: 0.6,
      latestHardAt: "2026-09-03T14:00:00.000Z",
    }],
    workload: {
      overdueCount: 2,
      dueTodayCount: 3,
      next7DaysCount: 8,
      next30DaysCount: 15,
      daily: futureDates.map((date, index) => ({ date, dueCount: index === 0 ? 3 : 0 })),
    },
    ...overrides,
  };
}