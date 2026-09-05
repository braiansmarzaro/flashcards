import { describe, expect, test } from "vitest";
import {
  FSRS_ALGORITHM_ID,
  FsrsSpacedRepetition,
  type StoredCardSchedule,
} from "@/app/lib/domain/spaced-repetition";

describe("FSRS spaced repetition", () => {
  const NOW = new Date("2026-09-03T10:00:00.000Z");

  test("creates a validated deterministic New schedule", () => {
    expect.assertions(1);
    const schedule = new FsrsSpacedRepetition().createSchedule("card-1", NOW);

    expect(schedule).toEqual({
      cardId: "card-1",
      algorithmId: FSRS_ALGORITHM_ID,
      dueAt: NOW.toISOString(),
      state: {
        state: "new",
        lastReviewAt: null,
        stability: 0,
        difficulty: 0,
        elapsedDays: 0,
        scheduledDays: 0,
        learningSteps: 0,
        repetitions: 0,
        lapses: 0,
      },
    });
  });

  test("maps Hard to Again and requeues it once", () => {
    expect.assertions(4);
    const algorithm = new FsrsSpacedRepetition();
    const reviewed = algorithm.review(algorithm.createSchedule("card-1", NOW), "hard", NOW);

    expect(reviewed.dueAt).toBe("2026-09-03T10:10:00.000Z");
    expect(reviewed.state.state).toBe("learning");
    expect(reviewed.state.repetitions).toBe(1);
    expect(reviewed.repeatInSession).toBe(true);
  });

  test("schedules Easy later than Good for equivalent New cards", () => {
    expect.assertions(4);
    const algorithm = new FsrsSpacedRepetition();
    const schedule = algorithm.createSchedule("card-1", NOW);
    const good = algorithm.review(schedule, "good", NOW);
    const easy = algorithm.review(schedule, "easy", NOW);

    expect(good.dueAt).toBe("2026-09-05T10:00:00.000Z");
    expect(easy.dueAt).toBe("2026-09-11T10:00:00.000Z");
    expect(good.state.state).toBe("review");
    expect(new Date(easy.dueAt).getTime()).toBeGreaterThan(new Date(good.dueAt).getTime());
  });

  test("selects non-New cards only at or after their exact due instant", () => {
    expect.assertions(1);
    const algorithm = new FsrsSpacedRepetition();
    const state = algorithm.review(algorithm.createSchedule("due", NOW), "good", NOW).state;
    const schedules: StoredCardSchedule[] = [
      { cardId: "overdue", algorithmId: FSRS_ALGORITHM_ID, dueAt: "2026-09-05T09:59:59.999Z", state },
      { cardId: "due", algorithmId: FSRS_ALGORITHM_ID, dueAt: "2026-09-05T10:00:00.000Z", state },
      { cardId: "future", algorithmId: FSRS_ALGORITHM_ID, dueAt: "2026-09-05T10:00:00.001Z", state },
      { cardId: "new", algorithmId: FSRS_ALGORITHM_ID, dueAt: NOW.toISOString(), state: algorithm.createSchedule("new", NOW).state },
    ];

    expect(algorithm.selectCards(schedules, new Date("2026-09-05T10:00:00.000Z"))).toEqual(["overdue", "due"]);
  });

  test("rejects malformed and unsupported persisted schedule state", () => {
    expect.assertions(2);
    const algorithm = new FsrsSpacedRepetition();

    expect(() => algorithm.review({ cardId: "card-1", algorithmId: FSRS_ALGORITHM_ID, dueAt: NOW.toISOString(), state: {} }, "good", NOW)).toThrow(/schedule/i);
    expect(() => algorithm.review({ cardId: "card-1", algorithmId: "future-v2", dueAt: NOW.toISOString(), state: algorithm.createSchedule("card-1", NOW).state }, "good", NOW)).toThrow(/schedule/i);
  });
});