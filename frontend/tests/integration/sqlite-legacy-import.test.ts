// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS, makeDocument } from "../fixtures/study";

describe("SQLite legacy import", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  test("replaces a pristine seed once and replays the same import", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime() });
    const command = { commandId: IDS.event, document: makeDocument() };
    const first = repository.importLegacy(command);
    const replay = repository.importLegacy(command);
    expect(replay).toEqual(first);
    expect(first).toMatchObject({ cardIds: [IDS.card1], completed: true });
    expect(repository.loadState().cards).toEqual(command.document.cards);
    expect(repository.loadState().legacyImportEligible).toBe(false);
  });

  test("rejects import after learner activity without changing either state", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(undefined, [IDS.card2]) });
    repository.createCard({ commandId: IDS.card3, term: "déjà", explanation: "auparavant" });
    const before = repository.loadState().cards;
    expect(() => repository!.importLegacy({ commandId: IDS.event, document: makeDocument() })).toThrowError(/eligible/i);
    expect(repository.loadState().cards).toEqual(before);
  });

  test("rolls back an interrupted import", () => {
    expect.hasAssertions();
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(), failAt: (checkpoint) => { if (checkpoint === "import:after-delete") throw new Error("interrupted"); } });
    const before = repository.loadState().cards.map((card) => card.id);
    expect(() => repository!.importLegacy({ commandId: IDS.event, document: makeDocument() })).toThrowError("interrupted");
    expect(repository.loadState().cards.map((card) => card.id)).toEqual(before);
    expect(repository.loadState().legacyImportEligible).toBe(true);
  });
});