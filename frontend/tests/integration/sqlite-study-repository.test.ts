// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { FRENCH_DATASET } from "@/app/lib/dataset";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setAllStoredSchedules, setStoredSchedule, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite study repository", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  function makeAllCardsDue(): void {
    setAllStoredSchedules(repository!.database.connection, {
      dueAt: "2026-09-03T10:00:00.000Z",
      algorithmId: "fsrs-6-v1",
      state: makeFsrsCardState(),
    });
  }

  test("preserves removed bundled cards and learner cards after restart", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.card1]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const initialCount = repository.loadState().cards.length;
    const bundledCardId = repository.loadState().cards.find((candidate) => candidate.origin === "bundled")!.id;

    const card = repository.createCard({ commandId: IDS.event, term: "éphémère", explanation: "Qui dure peu." });
    expect(card.id).toBe(IDS.card1);
    expect(repository.loadState().cards).toHaveLength(initialCount + 1);
    repository.database.connection.prepare("DELETE FROM cards WHERE id = ?").run(bundledCardId);
    const updatedBundledCard = FRENCH_DATASET.cards.find((candidate) => candidate.id !== bundledCardId)!;
    repository.database.connection.prepare("UPDATE cards SET explanation = 'outdated' WHERE id = ?").run(updatedBundledCard.id);
    repository.close();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    expect(repository.loadState().cards.find((candidate) => candidate.id === IDS.card1)?.kind).toBe("word-explanation");
    expect(repository.loadState().cards.find((candidate) => candidate.id === bundledCardId)).toBeUndefined();
    expect(repository.loadState().cards.find((candidate) => candidate.id === updatedBundledCard.id)?.explanation)
      .toBe("outdated");
    expect(repository.loadState().cards).toHaveLength(initialCount);
  });

  test("selects only due reviews in due-time then card-ID order", () => {
    expect.assertions(5);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const [first, second, third, fourth] = repository.loadState().cards.map((card) => card.id).toSorted();
    const reviewState = makeFsrsCardState();
    setStoredSchedule(repository.database.connection, first, { dueAt: "2026-09-03T09:00:00.000Z", algorithmId: "fsrs-6-v1", state: reviewState });
    setStoredSchedule(repository.database.connection, second, { dueAt: "2026-09-03T10:00:00.000Z", algorithmId: "fsrs-6-v1", state: reviewState });
    setStoredSchedule(repository.database.connection, third, { dueAt: "2026-09-03T10:00:00.001Z", algorithmId: "fsrs-6-v1", state: reviewState });
    setStoredSchedule(repository.database.connection, fourth, { dueAt: "2026-09-03T08:00:00.000Z", algorithmId: "fsrs-6-v1", state: makeFsrsCardState({ state: "new", lastReviewAt: null }) });

    const state = repository.loadState();
    expect(state.dueReviewCount).toBe(2);
    expect(state.nextReviewAt).toBe("2026-09-03T10:00:00.001Z");
    expect(repository.startSession({ commandId: IDS.card3 }).activeSession?.startingCardIds).toEqual([first, second]);
    expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM session_cards").get()).toEqual({ count: 2 });
    const plan = repository.database.connection.prepare(`
      EXPLAIN QUERY PLAN SELECT card_id FROM card_progress WHERE due_at <= ? ORDER BY due_at, card_id
    `).all("2026-09-03T10:00:00.000Z") as Array<{ detail: string }>;
    expect(plan.some((row) => row.detail.includes("card_progress_due_at"))).toBe(true);
  });

  test("rates the queue head exactly once for an exact command replay", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession?.queue[0];
    expect(cardId).toBeTruthy();

    const command = { commandId: IDS.card2, sessionId: IDS.session, cardId: cardId!, rating: "good" as const };
    const first = repository.rateCard(command);
    const replay = repository.rateCard(command);
    expect(replay).toEqual(first);
    expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get()).toEqual({ count: 1 });
  });

  test("starts new sessions with cards at their exact FSRS due boundary", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, ...Array.from({ length: FRENCH_DATASET.cards.length }, (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`), IDS.card1]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
    const cardIds = repository.loadState().cards.map((card) => card.id);
    let state = repository.startSession({ commandId: IDS.card3 });
    expect(state.activeSession?.startingCardIds.toSorted()).toEqual(cardIds.toSorted());

    for (let index = 0; index < cardIds.length; index += 1) {
      const result = repository.rateCard({
        commandId: `00000000-0000-4000-8000-${String(index + 100).padStart(12, "0")}`,
        sessionId: IDS.session,
        cardId: state.activeSession!.queue[0],
        rating: "good",
      });
      state = result.state;
    }

    expect(state.activeSession).toBeNull();
    expect(repository.loadState().dueCardCount).toBe(0);
    expect(() => repository!.startSession({ commandId: IDS.card2 })).toThrowError(/no cards available/i);

    runtime.setTime("2026-09-14T10:00:00.000Z");
    expect(repository.startSession({ commandId: IDS.card1 }).activeSession?.startingCardIds.toSorted())
      .toEqual(cardIds.toSorted());
  });

  test("conflicts when a command id is reused with changed input", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(undefined, [IDS.card1]) });
    repository.createCard({ commandId: IDS.event, term: "un", explanation: "one" });
    expect(() => repository!.createCard({ commandId: IDS.event, term: "deux", explanation: "two" })).toThrowError(/different input/i);
    expect(repository.loadState().cards.filter((card) => card.origin === "learner")).toHaveLength(1);
  });

  test.each(["rating:after-event", "rating:after-queue", "rating:after-progress", "rating:after-completion"])(
    "rolls back the complete rating at %s",
    (checkpoint) => {
      expect.hasAssertions();
      temporary = createTemporarySqliteDatabase();
      const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
      repository = new SqliteStudyRepository({
        path: temporary.path,
        runtime,
        failAt: (current) => { if (current === checkpoint) throw new Error("injected failure"); },
      });
      makeAllCardsDue();
      const started = repository.startSession({ commandId: IDS.card3 });
      const cardId = started.activeSession!.queue[0];
      expect(() => repository!.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" })).toThrowError("injected failure");
      expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get()).toEqual({ count: 0 });
      expect(repository.loadState().activeSession?.queue[0]).toBe(cardId);
      expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.reviewCount).toBe(0);
    },
  );
});