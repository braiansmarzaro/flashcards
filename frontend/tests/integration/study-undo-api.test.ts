// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { POST } from "@/app/api/study/sessions/[sessionId]/undo/route";
import { StudyService, setStudyServiceForTests } from "@/app/lib/server/study-service";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setAllStoredSchedules, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("study undo API", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    setStudyServiceForTests(undefined);
    repository?.close();
    temporary?.cleanup();
  });

  test("rejects malformed undo input before repository access", async () => {
    expect.hasAssertions();
    const response = await POST(new Request("http://localhost/api/study/sessions/invalid/undo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commandId: "invalid", ratingEventId: "invalid" }),
    }), { params: Promise.resolve({ sessionId: "invalid" }) });
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  test("restores the exact prior schedule after a completed rating", async () => {
    expect.assertions(4);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    repository.updatePreferences({ commandId: IDS.card1, dailyNewCardLimit: 0 });
    setAllStoredSchedules(repository.database.connection, {
      dueAt: "2026-09-03T10:00:00.000Z",
      algorithmId: "fsrs-6-v1",
      state: makeFsrsCardState(),
    });
    setStudyServiceForTests(new StudyService(repository));
    const started = repository.startSession({ commandId: IDS.card2 });
    const cardId = started.activeSession!.queue[0];
    repository.database.connection.prepare("DELETE FROM session_queue WHERE session_id = ? AND card_id <> ?")
      .run(IDS.session, cardId);
    repository.database.connection.prepare("DELETE FROM session_cards WHERE session_id = ? AND card_id <> ?")
      .run(IDS.session, cardId);
    const before = repository.database.connection.prepare(`
      SELECT due_at, algorithm_id, algorithm_state FROM card_progress WHERE card_id = ?
    `).get(cardId);
    const rated = repository.rateCard({ commandId: IDS.card3, sessionId: IDS.session, cardId, rating: "easy" });

    const response = await POST(new Request("http://localhost/api/study/sessions/id/undo", {
      method: "POST",
      body: JSON.stringify({ commandId: "00000000-0000-4000-8000-000000000099", ratingEventId: rated.ratingEventId }),
    }), { params: Promise.resolve({ sessionId: IDS.session }) });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ state: { activeSession: { status: "active" } } });
    expect(repository.database.connection.prepare(`
      SELECT due_at, algorithm_id, algorithm_state FROM card_progress WHERE card_id = ?
    `).get(cardId)).toEqual(before);
    expect(repository.loadRatingHistory(cardId).at(-1)?.reversedAt).toBe(runtime.now().toISOString());
  });
});