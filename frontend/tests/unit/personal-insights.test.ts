import { describe, expect, test } from "vitest";
import { projectActivityInsights } from "@/app/lib/domain/activity-insights";
import { projectRetentionInsights } from "@/app/lib/domain/retention-insights";
import { projectDifficultCardInsights } from "@/app/lib/domain/difficult-card-insights";
import { projectReviewWorkload } from "@/app/lib/domain/workload-insights";
import {
  makeInsightCardFact,
  makeInsightRatingFact,
  makeInsightScheduleFact,
  makeReversedInsightRatingFact,
} from "../fixtures/personal-insights";

describe("personal activity insights", () => {
  test("zero-fills 30 local dates and summarizes trailing 7 and 30 days", () => {
    expect.assertions(4);
    const result = projectActivityInsights([
      makeInsightRatingFact({ committedAt: "2026-09-04T10:00:00.000Z" }),
      makeInsightRatingFact({ id: "event-2", committedAt: "2026-08-30T10:00:00.000Z" }),
      makeInsightRatingFact({ id: "event-3", committedAt: "2026-08-10T10:00:00.000Z" }),
    ], "2026-09-04T12:00:00.000Z", "UTC");

    expect(result.daily).toHaveLength(30);
    expect(result.daily[0]).toEqual({ date: "2026-08-06", reviewCount: 0 });
    expect(result.last7Days).toEqual({ days: 7, reviewCount: 2, activeDayCount: 2 });
    expect(result.last30Days).toEqual({ days: 30, reviewCount: 3, activeDayCount: 3 });
  });

  test("includes the exact first local date and excludes the prior instant", () => {
    expect.assertions(2);
    const result = projectActivityInsights([
      makeInsightRatingFact({ id: "included", committedAt: "2026-08-06T03:00:00.000Z" }),
      makeInsightRatingFact({ id: "excluded", committedAt: "2026-08-06T02:59:59.999Z" }),
    ], "2026-09-04T12:00:00.000Z", "America/Sao_Paulo");

    expect(result.last30Days.reviewCount).toBe(1);
    expect(result.daily[0]).toEqual({ date: "2026-08-06", reviewCount: 1 });
  });

  test("excludes reversed events from every activity value", () => {
    expect.assertions(3);
    const result = projectActivityInsights([
      makeInsightRatingFact(),
      makeReversedInsightRatingFact(),
    ], "2026-09-04T12:00:00.000Z", "UTC");

    expect(result.last7Days.reviewCount).toBe(1);
    expect(result.last30Days.reviewCount).toBe(1);
    expect(result.daily.at(-1)?.reviewCount).toBe(1);
  });
});

describe("personal retention and difficult-card insights", () => {
  test("calculates nullable daily and trailing retention from effective attempts", () => {
    expect.assertions(5);
    const result = projectRetentionInsights([
      makeInsightRatingFact({ id: "hard", rating: "hard" }),
      makeInsightRatingFact({ id: "good", rating: "good" }),
      makeInsightRatingFact({ id: "easy", rating: "easy", committedAt: "2026-08-10T12:00:00.000Z" }),
      makeReversedInsightRatingFact({ id: "reversed", rating: "hard" }),
    ], "2026-09-04T12:00:00.000Z", "UTC");

    expect(result.last7Days).toEqual({ successfulCount: 1, attemptCount: 2, rate: 0.5 });
    expect(result.last30Days).toEqual({ successfulCount: 2, attemptCount: 3, rate: 2 / 3 });
    expect(result.daily[0].rate).toBeNull();
    expect(result.daily.at(-1)?.attemptCount).toBe(2);
    expect(result.daily.at(-1)?.successfulCount).toBe(1);
  });

  test("qualifies, ranks, tie-breaks, and limits prompt-only difficult cards", () => {
    expect.assertions(4);
    const cards = Array.from({ length: 12 }, (_, index) => makeInsightCardFact({
      cardId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      prompt: `Prompt ${index + 1}`,
    }));
    const events = cards.flatMap((card, index) => [
      makeInsightRatingFact({ id: `${card.cardId}-1`, cardId: card.cardId, rating: "hard", committedAt: `2026-09-0${index % 4 + 1}T10:00:00.000Z` }),
      makeInsightRatingFact({ id: `${card.cardId}-2`, cardId: card.cardId, rating: "hard" }),
      makeInsightRatingFact({ id: `${card.cardId}-3`, cardId: card.cardId, rating: "good" }),
    ]);
    const result = projectDifficultCardInsights(events, cards);

    expect(result).toHaveLength(10);
    expect(result.slice(0, 2).map((card) => card.cardId)).toEqual(cards.slice(0, 2).map((card) => card.cardId));
    expect(result[0]).not.toHaveProperty("answer");
    expect(projectDifficultCardInsights(events.slice(0, 2), cards)).toEqual([]);
  });
});

describe("personal review workload", () => {
  test("uses exact overdue checks and one local bucket per scheduled card", () => {
    expect.assertions(6);
    const result = projectReviewWorkload([
      makeInsightScheduleFact({ cardId: "overdue-prior-day", dueAt: "2026-09-03T23:59:59.999Z" }),
      makeInsightScheduleFact({ cardId: "overdue-today", dueAt: "2026-09-04T11:59:59.999Z" }),
      makeInsightScheduleFact({ cardId: "exact-now", dueAt: "2026-09-04T12:00:00.000Z" }),
      makeInsightScheduleFact({ cardId: "day-seven", dueAt: "2026-09-10T12:00:00.000Z" }),
      makeInsightScheduleFact({ cardId: "day-thirty", dueAt: "2026-10-03T12:00:00.000Z" }),
      makeInsightScheduleFact({ cardId: "outside", dueAt: "2026-10-04T12:00:00.000Z" }),
    ], "2026-09-04T12:00:00.000Z", "UTC");

    expect(result.overdueCount).toBe(3);
    expect(result.dueTodayCount).toBe(2);
    expect(result.next7DaysCount).toBe(3);
    expect(result.next30DaysCount).toBe(4);
    expect(result.daily).toHaveLength(30);
    expect(result.daily.reduce((total, day) => total + day.dueCount, 0)).toBe(4);
  });

  test("buckets DST dates by local calendar key", () => {
    expect.assertions(2);
    const result = projectReviewWorkload([
      makeInsightScheduleFact({ dueAt: "2026-03-08T04:59:59.999Z" }),
      makeInsightScheduleFact({ cardId: "dst", dueAt: "2026-03-08T05:00:00.000Z" }),
    ], "2026-03-08T12:00:00.000Z", "America/New_York");

    expect(result.dueTodayCount).toBe(1);
    expect(result.daily[0]).toEqual({ date: "2026-03-08", dueCount: 1 });
  });
});