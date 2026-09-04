import { describe, expect, test } from "vitest";
import {
  getProgress,
  rateStudySession,
  startStudySession,
  toggleCardSide,
} from "@/app/lib/domain/study-session";
import type { Card } from "@/app/lib/domain/types";
import { IDS, NOW, makeCard, makeCorrectionCard } from "../fixtures/study";

const cards: Card[] = [
  makeCard({ origin: "bundled", cefrLevel: "A1", sourceIds: ["french-wiktionary-2026-09-01"] }),
  makeCorrectionCard(),
  makeCard({ id: IDS.card3, term: "Q3" }),
];

describe("study session transitions", () => {
  test("starts and toggles without changing progress", () => {
    expect.assertions(4);
    const session = startStudySession(cards, IDS.session, NOW);
    expect(session.queue).toEqual([IDS.card1, IDS.card2, IDS.card3]);
    expect(toggleCardSide(session).currentSide).toBe("back");
    expect(getProgress(session)).toBe(0);
    expect(session.counts).toEqual({ hard: 0, good: 0, easy: 0, mastered: 0 });
  });

  test("rotates Hard, removes Good, masters Easy, and completes exactly", () => {
    expect.assertions(8);
    let session = startStudySession(cards, IDS.session, NOW);
    let currentCards = cards;
    ({ session, cards: currentCards } = rateStudySession(session, currentCards, "hard", IDS.event, NOW));
    expect(session.queue).toEqual([IDS.card2, IDS.card3, IDS.card1]);
    expect(getProgress(session)).toBe(0);
    ({ session, cards: currentCards } = rateStudySession(session, currentCards, "good", `${IDS.event.slice(0, -1)}1`, NOW));
    expect(session.queue).toEqual([IDS.card3, IDS.card1]);
    ({ session, cards: currentCards } = rateStudySession(session, currentCards, "easy", `${IDS.event.slice(0, -1)}2`, NOW));
    expect(currentCards.find((card) => card.id === IDS.card3)?.mastery).toBe("mastered");
    expect(getProgress(session)).toBeCloseTo(2 / 3);
    ({ session } = rateStudySession(session, currentCards, "good", `${IDS.event.slice(0, -1)}3`, NOW));
    expect(session.status).toBe("completed");
    expect(session.queue).toEqual([]);
    expect(session.counts).toEqual({ hard: 1, good: 2, easy: 1, mastered: 1 });
  });

  test("ignores a duplicate transition id", () => {
    expect.assertions(2);
    const session = startStudySession(cards, IDS.session, NOW);
    const first = rateStudySession(session, cards, "good", IDS.event, NOW);
    const duplicate = rateStudySession(first.session, first.cards, "easy", IDS.event, NOW);
    expect(duplicate.session).toBe(first.session);
    expect(duplicate.cards).toBe(first.cards);
  });
});