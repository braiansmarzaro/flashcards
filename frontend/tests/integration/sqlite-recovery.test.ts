// @vitest-environment node

import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import { afterEach, describe, expect, test } from "vitest";
import { createVerifiedDatabaseBackup } from "@/app/lib/server/database-recovery";
import { openStudyDatabase, type StudyDatabase } from "@/app/lib/server/database";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite recovery", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let database: StudyDatabase | undefined;

  afterEach(() => {
    database?.close();
    temporary?.cleanup();
  });

  test("rejects a directory as a database without replacing it", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    mkdirSync(temporary.path);
    expect(() => openStudyDatabase({ path: temporary!.path })).toThrowError(/unavailable/i);
  });

  test("surfaces a locked database and retains committed state", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    database = openStudyDatabase({ path: temporary.path, busyTimeoutMs: 1 });
    const competing = new Database(temporary.path);
    competing.exec("BEGIN EXCLUSIVE");
    try {
      expect(() => database!.connection.prepare("INSERT INTO app_metadata (key, value) VALUES ('locked', 'yes')").run()).toThrow();
    } finally {
      competing.exec("ROLLBACK");
      competing.close();
    }
    expect(database.connection.prepare("SELECT value FROM app_metadata WHERE key = 'locked'").get()).toBeUndefined();
  });

  test("creates an integrity-checked backup before fresh initialization", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    const repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(undefined, [IDS.card1]) });
    repository.createCard({ commandId: IDS.event, term: "avant", explanation: "before" });
    const backupPath = createVerifiedDatabaseBackup(repository.database);
    expect(existsSync(backupPath)).toBe(true);
    const backup = new Database(backupPath, { readonly: true });
    expect(backup.pragma("integrity_check", { simple: true })).toBe("ok");
    expect(backup.prepare("SELECT COUNT(*) AS count FROM cards WHERE origin = 'learner'").get()).toEqual({ count: 1 });
    backup.close();
    repository.close();
  });
});