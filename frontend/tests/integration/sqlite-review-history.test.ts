// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite review history", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  test("derives elapsed time and retains a reversed rating after undo", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    const rated = repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" });

    runtime.setTime("2026-09-03T10:00:04.000Z");
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.elapsedSinceLastRatingMs).toBe(4_000);
    const undone = repository.undoRating({ commandId: IDS.card1, sessionId: IDS.session, ratingEventId: rated.ratingEventId });
    expect(undone.state.progress.find((progress) => progress.cardId === cardId)).toMatchObject({ lastRating: null, lastRatedAt: null, reviewCount: 0 });
    expect(repository.loadRatingHistory(cardId)).toEqual([
      expect.objectContaining({ id: rated.ratingEventId, rating: "good", reversedAt: "2026-09-03T10:00:04.000Z" }),
    ]);
  });

  test("clamps elapsed time when the host clock moves backward", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "hard" });
    runtime.setTime("2026-09-03T09:00:00.000Z");
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.elapsedSinceLastRatingMs).toBe(0);
  });

  test("rejects expired undo and retains history across restart", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    const rated = repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "easy" });
    runtime.setTime("2026-09-03T10:00:06.000Z");
    expect(() => repository!.undoRating({ commandId: IDS.card1, sessionId: IDS.session, ratingEventId: rated.ratingEventId })).toThrowError(/no longer/i);
    repository.close();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    expect(repository.loadRatingHistory(cardId)).toHaveLength(1);
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)).toMatchObject({ lastRating: "easy", reviewCount: 1 });
  });
});