// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite study repository", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  test("seeds once, creates a card, and retains it after restart", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.card1]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const initialCount = repository.loadState().cards.length;

    const card = repository.createCard({ commandId: IDS.event, term: "éphémère", explanation: "Qui dure peu." });
    expect(card.id).toBe(IDS.card1);
    expect(repository.loadState().cards).toHaveLength(initialCount + 1);
    repository.close();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    expect(repository.loadState().cards.find((candidate) => candidate.id === IDS.card1)?.kind).toBe("word-explanation");
  });

  test("rates the queue head exactly once for an exact command replay", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession?.queue[0];
    expect(cardId).toBeTruthy();

    const command = { commandId: IDS.card2, sessionId: IDS.session, cardId: cardId!, rating: "good" as const };
    const first = repository.rateCard(command);
    const replay = repository.rateCard(command);
    expect(replay).toEqual(first);
    expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get()).toEqual({ count: 1 });
  });

  test("shows only due cards and makes a reviewed card available at its next interval", () => {
    expect.assertions(7);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event, IDS.card1]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const dueCardId = repository.loadState().cards[0].id;
    repository.database.connection.prepare("UPDATE card_progress SET due_at = '2099-01-01T00:00:00.000Z'").run();
    repository.database.connection.prepare("UPDATE card_progress SET due_at = ? WHERE card_id = ?")
      .run("2026-09-03T10:00:00.000Z", dueCardId);

    expect(repository.loadState().dueCardCount).toBe(1);
    const started = repository.startSession({ commandId: IDS.card3 });
    expect(started.activeSession?.queue).toEqual([dueCardId]);
    const rated = repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId: dueCardId, rating: "good" });
    expect(rated.state.activeSession).toBeNull();
    expect(rated.state.dueCardCount).toBe(0);
    expect(rated.state.progress.find((progress) => progress.cardId === dueCardId)?.dueAt)
      .toBe("2026-09-04T10:00:00.000Z");

    runtime.setTime("2026-09-04T10:00:00.000Z");
    expect(repository.loadState().dueCardCount).toBe(1);
    expect(repository.startSession({ commandId: IDS.card1 }).activeSession?.queue).toEqual([dueCardId]);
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
      const started = repository.startSession({ commandId: IDS.card3 });
      const cardId = started.activeSession!.queue[0];
      expect(() => repository!.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" })).toThrowError("injected failure");
      expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get()).toEqual({ count: 0 });
      expect(repository.loadState().activeSession?.queue[0]).toBe(cardId);
      expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.reviewCount).toBe(0);
    },
  );
});