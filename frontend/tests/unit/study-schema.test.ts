import { describe, expect, test } from "vitest";
import { migrateVersion1Document, validateStudyDocument } from "@/app/lib/persistence/study-schema";
import { IDS, makeCard, makeDocument, makePersistedSession, makeVersion1Document } from "../fixtures/study";

describe("validateStudyDocument", () => {
  test("accepts a valid version 2 document", () => {
    expect.assertions(1);
    expect(validateStudyDocument(makeDocument()).success).toBe(true);
  });

  test("rejects invalid versions and discriminated card fields", () => {
    expect.assertions(3);
    expect(validateStudyDocument({ ...makeDocument(), schemaVersion: 1 }).success).toBe(false);
    expect(validateStudyDocument(makeDocument({ cards: [makeCard({ term: " " })] })).success).toBe(false);
    expect(validateStudyDocument(makeDocument({ cards: [makeCard({ explanation: "x".repeat(20_001) })] })).success).toBe(false);
  });

  test("accepts growing collections while rejecting invalid relationships and counters", () => {
    expect.assertions(4);
    const growingCollection = Array.from({ length: 501 }, (_, index) =>
      makeCard({ id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}` }),
    );
    const cardIds = growingCollection.map((card) => card.id);
    expect(validateStudyDocument(makeDocument({
      cards: growingCollection,
      activeSession: makePersistedSession({ startingCardIds: cardIds, queue: cardIds }),
    })).success).toBe(true);
    expect(validateStudyDocument(makeDocument({ cards: [makeCard(), makeCard()] })).success).toBe(false);
    expect(validateStudyDocument(makeDocument({ activeSession: makePersistedSession({ queue: [IDS.card2] }) })).success).toBe(false);
    expect(validateStudyDocument(makeDocument({ activeSession: makePersistedSession({ counts: { hard: 1, good: 0, easy: 0, mastered: 0 } }) })).success).toBe(false);
  });

  test("migrates version 1 without injecting bundled cards", () => {
    expect.assertions(4);
    const result = migrateVersion1Document(makeVersion1Document());
    expect(result.success).toBe(true);
    expect(result.success && result.data.schemaVersion).toBe(2);
    expect(result.success && result.data.seededDatasetVersion).toBeNull();
    expect(result.success && result.data.cards).toEqual([expect.objectContaining({
      id: IDS.card1,
      kind: "word-explanation",
      origin: "learner",
      cefrLevel: null,
      sourceIds: [],
      term: "Question",
      explanation: "Answer",
    })]);
  });
});