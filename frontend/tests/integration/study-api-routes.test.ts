// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { POST as createCard } from "@/app/api/study/cards/route";
import { GET as getState } from "@/app/api/study/state/route";
import { POST as startSession } from "@/app/api/study/sessions/route";
import { POST as rateCard } from "@/app/api/study/sessions/[sessionId]/ratings/route";
import { StudyService, setStudyServiceForTests } from "@/app/lib/server/study-service";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("study API routes", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    setStudyServiceForTests(undefined);
    repository?.close();
    temporary?.cleanup();
  });

  function arrangeService(ids: string[]): void {
    temporary = createTemporarySqliteDatabase();
    repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime(undefined, ids) });
    setStudyServiceForTests(new StudyService(repository));
  }

  test("rejects malformed card requests without cacheable errors", async () => {
    expect.hasAssertions();
    const response = await createCard(new Request("http://localhost/api/study/cards", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commandId: "not-a-uuid", term: "", explanation: "" }),
    }));
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({ error: { code: "INVALID_REQUEST" } });
  });

  test("returns no-store state and commits card, session, and rating operations", async () => {
    expect.hasAssertions();
    arrangeService([IDS.card1, IDS.session, IDS.event]);
    const stateResponse = getState();
    expect(stateResponse.status).toBe(200);
    expect(stateResponse.headers.get("cache-control")).toBe("no-store");
    const cardResponse = await createCard(new Request("http://localhost/api/study/cards", {
      method: "POST",
      body: JSON.stringify({ commandId: IDS.card2, term: "œuvre", explanation: "création" }),
    }));
    expect(cardResponse.status).toBe(201);
    const sessionResponse = await startSession(new Request("http://localhost/api/study/sessions", {
      method: "POST",
      body: JSON.stringify({ commandId: IDS.card3 }),
    }));
    expect(sessionResponse.status).toBe(201);
    const state = await sessionResponse.json();
    const ratingResponse = await rateCard(new Request("http://localhost/api/study/rating", {
      method: "POST",
      body: JSON.stringify({ commandId: "00000000-0000-4000-8000-000000000099", cardId: state.activeSession.queue[0], rating: "good" }),
    }), { params: Promise.resolve({ sessionId: IDS.session }) });
    expect(ratingResponse.status).toBe(200);
    await expect(ratingResponse.json()).resolves.toMatchObject({ state: { serverNow: expect.any(String) }, undoExpiresAt: expect.any(String) });
  });

  test("returns safe conflict state for a stale rating", async () => {
    expect.hasAssertions();
    arrangeService([IDS.session]);
    await startSession(new Request("http://localhost/api/study/sessions", { method: "POST", body: JSON.stringify({ commandId: IDS.card3 }) }));
    const response = await rateCard(new Request("http://localhost/api/study/rating", {
      method: "POST",
      body: JSON.stringify({ commandId: IDS.event, cardId: IDS.card1, rating: "good" }),
    }), { params: Promise.resolve({ sessionId: IDS.session }) });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "STALE_SESSION_STATE" }, state: expect.any(Object) });
  });
});