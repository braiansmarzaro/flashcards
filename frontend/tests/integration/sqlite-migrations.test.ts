// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { openStudyDatabase, type StudyDatabase } from "@/app/lib/server/database";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";

describe("SQLite migrations", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let database: StudyDatabase | undefined;

  afterEach(() => {
    database?.close();
    temporary?.cleanup();
  });

  test("enables integrity constraints and applies the initial migration once", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    database = openStudyDatabase({ path: temporary.path });

    expect(database.connection.pragma("foreign_keys", { simple: true })).toBe(1);
    expect(database.connection.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get()).toEqual({ count: 4 });
    expect(database.connection.prepare("PRAGMA table_info(card_progress)").all())
      .toEqual(expect.arrayContaining([expect.objectContaining({ name: "due_at" })]));
    expect(database.connection.pragma("integrity_check", { simple: true })).toBe("ok");
    expect(database.connection.pragma("foreign_key_check")).toEqual([]);
  });

  test("retains one migration record across repeated reopen", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    for (let index = 0; index < 50; index += 1) {
      database = openStudyDatabase({ path: temporary.path });
      expect(database.connection.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get()).toEqual({ count: 4 });
      database.close();
      database = undefined;
    }
  });

  test("rejects a changed applied migration checksum", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    database = openStudyDatabase({ path: temporary.path });
    database.connection.prepare("UPDATE schema_migrations SET checksum = 'changed' WHERE version = 1").run();
    database.close();
    database = undefined;
    expect(() => openStudyDatabase({ path: temporary!.path })).toThrowError(/migration has changed/i);
  });

  test("enforces card shape and foreign-key constraints", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    database = openStudyDatabase({ path: temporary.path });
    expect(() => database!.connection.prepare(`
      INSERT INTO cards (id, kind, origin, cefr_level, term, explanation, created_at, updated_at)
      VALUES ('bad', 'word-explanation', 'learner', NULL, NULL, 'answer', 'now', 'now')
    `).run()).toThrow();
    expect(() => database!.connection.prepare(`
      INSERT INTO card_progress (card_id, mastery, review_count, updated_at)
      VALUES ('missing', 'learning', 0, 'now')
    `).run()).toThrow();
  });
});