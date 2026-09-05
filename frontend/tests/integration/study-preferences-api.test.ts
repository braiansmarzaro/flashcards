// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { POST as initializePreferences } from "@/app/api/study/preferences/initialize/route";
import { PUT as updatePreferences } from "@/app/api/study/preferences/route";
import { StudyService, setStudyServiceForTests } from "@/app/lib/server/study-service";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("study preferences API", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    setStudyServiceForTests(undefined);
    repository?.close();
    temporary?.cleanup();
  });

  function arrange(): void {
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(undefined, [IDS.session]) });
    setStudyServiceForTests(new StudyService(repository));
  }

  test("initializes a valid zone once and returns authoritative preferences", async () => {
    expect.assertions(3);
    arrange();
    const request = new Request("http://localhost/api/study/preferences/initialize", {
      method: "POST",
      body: JSON.stringify({ commandId: IDS.card1, timeZone: "America/Sao_Paulo" }),
    });

    const response = await initializePreferences(request);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ preferences: { dailyNewCardLimit: 10, timeZone: "America/Sao_Paulo" } });
    expect(repository!.initializePreferences({ commandId: IDS.card2, timeZone: "UTC" }).preferences.timeZone).toBe("America/Sao_Paulo");
  });

  test("validates zones and limit boundaries", async () => {
    expect.assertions(4);
    arrange();
    const invalidZone = await initializePreferences(new Request("http://localhost/api/study/preferences/initialize", {
      method: "POST",
      body: JSON.stringify({ commandId: IDS.card1, timeZone: "Mars/Olympus" }),
    }));
    expect(invalidZone.status).toBe(400);
    await expect(invalidZone.json()).resolves.toMatchObject({ error: { code: "INVALID_REQUEST" } });
    for (const limit of [-1, 101]) {
      const response = await updatePreferences(new Request("http://localhost/api/study/preferences", {
        method: "PUT",
        body: JSON.stringify({ commandId: crypto.randomUUID(), dailyNewCardLimit: limit }),
      }));
      expect(response.status).toBe(400);
    }
  });

  test("updates idempotently without changing an active session", async () => {
    expect.assertions(4);
    arrange();
    const started = repository!.startSession({ commandId: IDS.card1 });
    const body = { commandId: IDS.card2, dailyNewCardLimit: 0 };
    const first = await updatePreferences(new Request("http://localhost/api/study/preferences", { method: "PUT", body: JSON.stringify(body) }));
    const replay = await updatePreferences(new Request("http://localhost/api/study/preferences", { method: "PUT", body: JSON.stringify(body) }));
    expect(first.status).toBe(200);
    expect(await replay.json()).toEqual(await first.json());
    expect(repository!.loadState().preferences.dailyNewCardLimit).toBe(0);
    expect(repository!.loadState().activeSession?.startingCardIds).toEqual(started.activeSession?.startingCardIds);
  });
});