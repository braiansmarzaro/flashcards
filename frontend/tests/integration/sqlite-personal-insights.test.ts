// @vitest-environment node

import { afterEach, describe, expect, test } from "vitest";
import { StudyService } from "@/app/lib/server/study-service";
import { SqliteStudyRepository } from "@/app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase, setAllStoredSchedules, type TemporarySqliteDatabase } from "../fixtures/sqlite";
import { createFixedStudyRuntime, makeFsrsCardState } from "../fixtures/study-runtime";
import { IDS } from "../fixtures/study";

describe("SQLite personal insight facts", () => {
  let temporary: TemporarySqliteDatabase | undefined;
  let repository: SqliteStudyRepository | undefined;

  afterEach(() => {
    repository?.close();
    temporary?.cleanup();
  });

  test("returns effective lifetime history, prompt-only cards, and reviewed schedules without writes", () => {
    expect.assertions(7);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    const initialFacts = repository.loadPersonalInsightFacts();
    expect(initialFacts.ratingEvents).toEqual([]);
    expect(initialFacts.schedules).toEqual([]);
    expect(initialFacts.cards[0]).not.toHaveProperty("explanation");

    setAllStoredSchedules(repository.database.connection, { dueAt: "2026-09-03T10:00:00.000Z", algorithmId: "fsrs-6-v1", state: makeFsrsCardState() });
    const started = repository.startSession({ commandId: IDS.card1 });
    const cardId = started.activeSession!.queue[0];
    const rated = repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "hard" });
    repository.undoRating({ commandId: IDS.card3, sessionId: IDS.session, ratingEventId: rated.ratingEventId });
    const before = repository.database.connection.prepare("SELECT total_changes() AS count").get() as { count: number };
    const facts = repository.loadPersonalInsightFacts();

    expect(facts.ratingEvents).toEqual([]);
    expect(facts.schedules.length).toBeGreaterThan(0);
    expect(facts.cards.find((card) => card.cardId === cardId)?.prompt).toEqual(expect.any(String));
    expect(repository.database.connection.prepare("SELECT total_changes() AS count").get()).toEqual(before);
  });

  test("refreshes activity, difficulty, and workload after rating and undo", () => {
    expect.assertions(6);
    temporary = createTemporarySqliteDatabase();
    const runtime = createFixedStudyRuntime(undefined, [IDS.session, IDS.event, IDS.card3, "00000000-0000-4000-8000-000000000099"]);
    repository = new SqliteStudyRepository({ path: temporary.path, runtime });
    setAllStoredSchedules(repository.database.connection, { dueAt: "2026-09-03T10:00:00.000Z", algorithmId: "fsrs-6-v1", state: makeFsrsCardState() });
    const service = new StudyService(repository, runtime);
    const started = repository.startSession({ commandId: IDS.card1 });
    const cardId = started.activeSession!.queue[0];
    repository.rateCard({ commandId: IDS.card2, sessionId: IDS.session, cardId, rating: "hard" });
    const latest = repository.rateCard({ commandId: IDS.card3, sessionId: IDS.session, cardId: started.activeSession!.queue[1], rating: "hard" });
    const afterRatings = service.loadPersonalInsights("UTC");
    expect(afterRatings.activity.last30Days.reviewCount).toBe(2);
    expect(afterRatings.retention.last30Days.rate).toBe(0);
    expect(afterRatings.workload.daily).toHaveLength(30);

    runtime.advanceBy(1_000);
    repository.undoRating({ commandId: "00000000-0000-4000-8000-000000000098", sessionId: IDS.session, ratingEventId: latest.ratingEventId });
    const afterUndo = service.loadPersonalInsights("UTC");
    expect(afterUndo.activity.last30Days.reviewCount).toBe(1);
    expect(afterUndo.retention.last30Days.attemptCount).toBe(1);
    expect(afterUndo.difficultCards).toEqual([]);
  });
});