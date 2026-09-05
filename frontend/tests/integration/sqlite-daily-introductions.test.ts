// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setStoredSchedule, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite daily introductions", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  test("defaults to ten available New cards", () => {
    expect.assertions(3);
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime() });

    expect(repository.loadState().preferences.dailyNewCardLimit).toBe(10);
    expect(repository.loadState().dueReviewCount).toBe(0);
    expect(repository.loadState().availableNewCount).toBe(10);
  });

  test("selects due reviews before the remaining New allowance and records introductions once", () => {
    expect.assertions(6);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const [dueCardId, ...newCardIds] = repository.loadState().cards.map((card) => card.id).toSorted();
    setStoredSchedule(repository.database.connection, dueCardId, {
      dueAt: "2026-09-03T10:00:00.000Z",
      algorithmId: "fsrs-6-v1",
      state: makeFsrsCardState(),
    });
    repository.updatePreferences({ commandId: IDS.card1, dailyNewCardLimit: 2 });

    const first = repository.startSession({ commandId: IDS.card2 });
    expect(first.activeSession?.startingCardIds).toEqual([dueCardId, ...newCardIds.slice(0, 2)]);
    expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM daily_card_introductions").get()).toEqual({ count: 2 });
    expect(repository.startSession({ commandId: IDS.card2 })).toEqual(first);
    expect(repository.database.connection.prepare("SELECT COUNT(*) AS count FROM daily_card_introductions").get()).toEqual({ count: 2 });

    repository.updatePreferences({ commandId: IDS.card3, dailyNewCardLimit: 0 });
    expect(repository.loadState().activeSession?.startingCardIds).toEqual(first.activeSession?.startingCardIds);
    expect(repository.loadState().availableNewCount).toBe(0);
  });

  test("retains the consumed allowance after restart", () => {
    expect.assertions(2);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    repository.updatePreferences({ commandId: IDS.card1, dailyNewCardLimit: 2 });
    repository.startSession({ commandId: IDS.card2 });
    repository.close();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });

    expect(repository.loadState().preferences.dailyNewCardLimit).toBe(2);
    expect(repository.loadState().availableNewCount).toBe(0);
  });
});