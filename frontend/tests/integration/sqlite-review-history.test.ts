// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setAllStoredSchedules, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";
import Database from "better-sqlite3";

function storedSchedule(repository: SqliteStudyRepository, cardId: string) {
  return repository.database.connection.prepare(`
    SELECT due_at, algorithm_id, algorithm_state FROM card_progress WHERE card_id = ?
  `).get(cardId) as { due_at: string; algorithm_id: string; algorithm_state: string };
}

describe("SQLite review history", () => {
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

  test("derives elapsed time and retains a reversed rating after undo", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    const initialProgress = repository.loadState().progress.find((progress) => progress.cardId === cardId)!;
    const initialSchedule = storedSchedule(repository, cardId);
    const rated = repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" });
    const ratedProgress = rated.state.progress.find((progress) => progress.cardId === cardId)!;
    const ratedSchedule = storedSchedule(repository, cardId);
    expect(ratedProgress).toMatchObject({
      lastRating: "good",
      reviewCount: 1,
      dueAt: "2026-09-14T10:00:00.000Z",
      algorithmId: "fsrs-6-v1",
      scheduleState: "review",
    });

    repository.close();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)).toMatchObject({
      dueAt: ratedProgress.dueAt,
      algorithmId: ratedProgress.algorithmId,
    });
    expect(storedSchedule(repository, cardId)).toEqual(ratedSchedule);

    runtime.setTime("2026-09-03T10:00:04.000Z");
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.elapsedSinceLastRatingMs).toBe(4_000);
    const undone = repository.undoRating({ commandId: IDS.card1, sessionId: IDS.session, ratingEventId: rated.ratingEventId });
    expect(undone.state.progress.find((progress) => progress.cardId === cardId)).toMatchObject({
      lastRating: null,
      lastRatedAt: null,
      reviewCount: 0,
      dueAt: initialProgress.dueAt,
      algorithmId: initialProgress.algorithmId,
    });
    expect(storedSchedule(repository, cardId)).toEqual(initialSchedule);
    expect(repository.loadRatingHistory(cardId)).toEqual([
      expect.objectContaining({
        id: rated.ratingEventId,
        rating: "good",
        reversedAt: "2026-09-03T10:00:04.000Z",
        previousDueAt: initialProgress.dueAt,
        previousAlgorithmId: initialProgress.algorithmId,
        previousAlgorithmState: JSON.parse(initialSchedule.algorithm_state),
      }),
    ]);
  });

  test("clamps elapsed time when the host clock moves backward", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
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
    makeAllCardsDue();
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

  test("reconstructs missing schedule state from retained history", () => {
    expect.assertions(3);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" });
    repository.database.connection.prepare(`
      UPDATE card_progress SET due_at = NULL, algorithm_id = NULL, algorithm_state = '{}'
      WHERE card_id = ?
    `).run(cardId);
    repository.close();

    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const progress = repository.loadState().progress.find((candidate) => candidate.cardId === cardId);
    expect(progress?.dueAt).toBe("2026-09-05T10:00:00.000Z");
    expect(progress?.algorithmId).toBe("fsrs-6-v1");
    expect(progress?.scheduleState).toBe("review");
  });

  test("reconstructs malformed current-version state without changing event history", () => {
    expect.assertions(3);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    makeAllCardsDue();
    const started = repository.startSession({ commandId: IDS.card3 });
    const cardId = started.activeSession!.queue[0];
    repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "good" });
    const eventsBefore = repository.database.connection.prepare("SELECT * FROM rating_events ORDER BY id").all();
    repository.database.connection.prepare(`
      UPDATE card_progress SET algorithm_state = '{"state":"unsupported"}' WHERE card_id = ?
    `).run(cardId);
    repository.close();

    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    expect(storedSchedule(repository, cardId)).toMatchObject({
      algorithm_id: "fsrs-6-v1",
      due_at: "2026-09-05T10:00:00.000Z",
    });
    expect(repository.database.connection.prepare("SELECT * FROM rating_events ORDER BY id").all()).toEqual(eventsBefore);
    expect(repository.loadState().progress.find((progress) => progress.cardId === cardId)?.scheduleState).toBe("review");
  });

  test("rolls back every schedule when reconciliation is interrupted", () => {
    expect.assertions(2);
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime() });
    repository.database.connection.prepare("UPDATE card_progress SET algorithm_id = 'future-v2'").run();
    const before = repository.database.connection.prepare(`
      SELECT card_id, due_at, algorithm_id, algorithm_state FROM card_progress ORDER BY card_id
    `).all();
    repository.close();
    repository = undefined;

    expect(() => new SqliteStudyRepository({
      path: temporary!.path,
      runtime: createFixedStudyRuntime(),
      failAt: (checkpoint) => { if (checkpoint === "reconcile:after-schedule") throw new Error("interrupted"); },
    })).toThrowError("interrupted");
    const database = new Database(temporary.path);
    expect(database.prepare(`
      SELECT card_id, due_at, algorithm_id, algorithm_state FROM card_progress ORDER BY card_id
    `).all()).toEqual(before);
    database.close();
  });
});