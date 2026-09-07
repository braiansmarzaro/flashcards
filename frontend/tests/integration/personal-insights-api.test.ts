// @vitest-environment node

import { afterEach, describe, expect, test, vi } from "vitest";
import { GET as getInsights } from "@/app/api/study/insights/route";
import { StudyService, setStudyServiceForTests } from "@/app/lib/server/study-service";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setAllStoredSchedules, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("personal insights API", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    setStudyServiceForTests(undefined);
    repository?.close();
    temporary?.cleanup();
  });

  function arrange() {
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime("2026-09-04T12:00:00.000Z", [IDS.session, IDS.event, IDS.card3]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    setAllStoredSchedules(repository.database.connection, {
      dueAt: "2026-09-04T12:00:00.000Z",
      algorithmId: "fsrs-6-v1",
      state: makeFsrsCardState(),
    });
    setStudyServiceForTests(new StudyService(repository, runtime));
    return runtime;
  }

  test("returns authoritative context and effective activity without writing", async () => {
    expect.assertions(8);
    const runtime = arrange();
    const started = repository!.startSession({ commandId: IDS.card1 });
    const cardId = started.activeSession!.queue[0];
    const reversed = repository!.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "hard" });
    runtime.advanceBy(1_000);
    repository!.undoRating({ commandId: "00000000-0000-4000-8000-000000000030", sessionId: IDS.session, ratingEventId: reversed.ratingEventId });
    repository!.rateCard({ commandId: "00000000-0000-4000-8000-000000000031", sessionId: IDS.session, cardId, rating: "good" });
    const before = repository!.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get() as { count: number };

    const response = getInsights(new Request("http://localhost/api/study/insights?timeZone=UTC"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      generatedAt: "2026-09-04T12:00:01.000Z",
      timeZone: "UTC",
      activity: { last7Days: { reviewCount: 1 }, last30Days: { reviewCount: 1 } },
    });
    const facts = repository!.loadPersonalInsightFacts();
    expect(facts.ratingEvents).toHaveLength(1);
    expect(facts.cards[0]).toEqual(expect.objectContaining({ cardId: expect.any(String), prompt: expect.any(String) }));
    expect(facts.cards[0]).not.toHaveProperty("explanation");
    expect(facts.schedules.length).toBeGreaterThan(0);
    expect(repository!.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get()).toEqual(before);
  });

  test("rejects an invalid zone before reading insight facts", async () => {
    expect.assertions(3);
    arrange();
    const read = vi.spyOn(repository!, "loadPersonalInsightFacts");

    const response = getInsights(new Request("http://localhost/api/study/insights?timeZone=Mars%2FOlympus"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "INVALID_TIME_ZONE" } });
    expect(read).not.toHaveBeenCalled();
  });
});