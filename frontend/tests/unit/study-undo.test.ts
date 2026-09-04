import { describe, expect, test } from "vitest";
import { normalizeReloadedSession, rateStudySession, startStudySession, undoLastRating } from "@/app/lib/domain/study-session";
import { IDS, NOW, makeCard, makeCorrectionCard } from "../fixtures/study";

const beforeExpiry = "2026-09-03T10:00:04.999Z";
const afterExpiry = "2026-09-03T10:00:05.001Z";

describe("undo rating", () => {
  test("restores queue, counts, and Easy mastery before expiry", () => {
    expect.assertions(4);
    const cards = [makeCorrectionCard({ id: IDS.card1 })];
    const session = startStudySession(cards, IDS.session, NOW);
    const rated = rateStudySession(session, cards, "easy", IDS.event, NOW);
    const undone = undoLastRating(rated.session, rated.cards, beforeExpiry);
    expect(undone.session.queue).toEqual([IDS.card1]);
    expect(undone.session.counts).toEqual({ hard: 0, good: 0, easy: 0, mastered: 0 });
    expect(undone.cards[0].mastery).toBe("learning");
    expect(undone.session.ratingEvents[0].reversedAt).toBe(beforeExpiry);
  });

  test("only reverses the latest rating", () => {
    expect.assertions(2);
    const cards = [makeCard(), makeCorrectionCard()];
    const first = rateStudySession(startStudySession(cards, IDS.session, NOW), cards, "good", IDS.event, NOW);
    const secondEvent = "00000000-0000-4000-8000-000000000021";
    const second = rateStudySession(first.session, first.cards, "easy", secondEvent, NOW);
    const undone = undoLastRating(second.session, second.cards, beforeExpiry);
    expect(undone.session.ratingEvents[0].reversedAt).toBeNull();
    expect(undone.session.ratingEvents[1].reversedAt).toBe(beforeExpiry);
  });

  test("ignores expired and repeated undo requests", () => {
    expect.assertions(2);
    const cards = [makeCard()];
    const rated = rateStudySession(startStudySession(cards, IDS.session, NOW), cards, "good", IDS.event, NOW);
    expect(undoLastRating(rated.session, rated.cards, afterExpiry).session).toBe(rated.session);
    const undone = undoLastRating(rated.session, rated.cards, beforeExpiry);
    expect(undoLastRating(undone.session, undone.cards, beforeExpiry).session).toBe(undone.session);
  });

  test("clears transient state after reload", () => {
    expect.assertions(3);
    const rated = rateStudySession(startStudySession([makeCard()], IDS.session, NOW), [makeCard()], "hard", IDS.event, NOW);
    const normalized = normalizeReloadedSession(rated.session);
    expect(normalized.currentSide).toBe("front");
    expect(normalized.undo).toBeNull();
    expect(normalized.activeTransitionId).toBeNull();
  });
});