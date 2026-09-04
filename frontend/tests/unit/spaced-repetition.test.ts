import { describe, expect, test } from "vitest";
import { AdaptiveSpacedRepetition } from "@/app/lib/domain/spaced-repetition";

describe("adaptive spaced repetition", () => {
  test("adapts intervals to ratings and repeats hard cards in-session", () => {
    expect.assertions(8);
    const algorithm = new AdaptiveSpacedRepetition();
    const now = new Date("2026-09-04T10:00:00.000Z");
    const initial = algorithm.createSchedule("card-1", now);

    const good = algorithm.review(initial, "good", now);
    expect(good.dueAt).toBe("2026-09-05T10:00:00.000Z");
    expect(good.repeatInSession).toBe(false);
    expect(good.mastery).toBe("learning");

    const secondGood = algorithm.review(good, "good", new Date(good.dueAt!));
    expect(secondGood.dueAt).toBe("2026-09-11T10:00:00.000Z");

    const easy = algorithm.review(initial, "easy", now);
    expect(easy.dueAt).toBe("2026-09-08T10:00:00.000Z");
    expect(easy.mastery).toBe("mastered");

    const hard = algorithm.review(secondGood, "hard", now);
    expect(hard.dueAt).toBe(now.toISOString());
    expect(hard.repeatInSession).toBe(true);
  });

  test("treats schedules from another algorithm as due and reinitializes them", () => {
    expect.assertions(3);
    const algorithm = new AdaptiveSpacedRepetition();
    const now = new Date("2026-09-04T10:00:00.000Z");
    const foreign = { cardId: "card-1", algorithmId: "other", dueAt: "2099-01-01T00:00:00.000Z", state: { opaque: true } };

    expect(algorithm.selectCards([foreign], now)).toEqual(["card-1"]);
    const reviewed = algorithm.review(foreign, "good", now);
    expect(reviewed.algorithmId).toBe(algorithm.id);
    expect(reviewed.dueAt).toBe("2026-09-05T10:00:00.000Z");
  });
});