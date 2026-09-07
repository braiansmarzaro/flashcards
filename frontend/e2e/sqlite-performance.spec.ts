import { performance } from "node:perf_hooks";
import { expect as playwrightExpect, test } from "@playwright/test";
import { FRENCH_DATASET } from "../app/lib/dataset";
import { SqliteStudyRepository } from "../app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase } from "../tests/fixtures/sqlite";
import { createFixedStudyRuntime } from "../tests/fixtures/study-runtime";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("keeps 95 percent of SQLite actions below 500 ms at target scale", () => {
  expect.hasAssertions();
  test.setTimeout(120_000);
  const temporary = createTemporarySqliteDatabase();
  const repository = new SqliteStudyRepository({ path: temporary.path, runtime: createFixedStudyRuntime() });
  try {
    const now = "2026-09-03T10:00:00.000Z";
    const insertCard = repository.database.connection.prepare(`
      INSERT INTO cards (id, kind, origin, cefr_level, term, explanation, created_at, updated_at)
      VALUES (?, 'word-explanation', 'learner', NULL, ?, 'answer', ?, ?)
    `);
    const insertProgress = repository.database.connection.prepare(`
      INSERT INTO card_progress (card_id, mastery, review_count, due_at, algorithm_id, algorithm_state, updated_at)
      VALUES (?, 'learning', 0, ?, 'fsrs-6-v1', ?, ?)
    `);
    const newSchedule = JSON.stringify({ state: "new", lastReviewAt: null, stability: 0, difficulty: 0,
      elapsedDays: 0, scheduledDays: 0, learningSteps: 0, repetitions: 0, lapses: 0 });
    repository.database.connection.transaction(() => {
      for (let index = FRENCH_DATASET.cards.length; index < 500; index += 1) {
        const id = `10000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
        insertCard.run(id, `Question ${index}`, now, now);
        insertProgress.run(id, now, newSchedule, now);
      }
    })();
    const state = repository.startSession({ commandId: "20000000-0000-4000-8000-000000000001" });
    const sessionId = state.activeSession!.id;
    const cardId = state.activeSession!.queue[0];
    const insertEvent = repository.database.connection.prepare(`
      INSERT INTO rating_events (id, command_id, session_id, card_id, rating, sequence, committed_at,
        previous_mastery, previous_review_count, previous_queue_position)
      VALUES (?, ?, ?, ?, 'hard', ?, ?, 'learning', 0, 0)
    `);
    repository.database.connection.transaction(() => {
      for (let index = 1; index <= 10_000; index += 1) {
        const suffix = String(index).padStart(12, "0");
        insertEvent.run(`30000000-0000-4000-8000-${suffix}`, `40000000-0000-4000-8000-${suffix}`, sessionId, cardId, index, now);
      }
    })();
    const durations: Record<"load" | "start" | "rate" | "undo", number[]> = { load: [], start: [], rate: [], undo: [] };
    const measure = (operation: keyof typeof durations, action: () => void) => {
      const started = performance.now();
      action();
      durations[operation].push(performance.now() - started);
    };
    for (let index = 0; index < 50; index += 1) {
      const suffix = (offset: number) => String(index * 3 + offset).padStart(12, "0");
      measure("load", () => { repository.loadState(); });
      measure("start", () => { repository.startSession({ commandId: "20000000-0000-4000-8000-000000000001" }); });
      let ratingEventId = "";
      measure("rate", () => {
        ratingEventId = repository.rateCard({
          commandId: `50000000-0000-4000-8000-${suffix(2)}`,
          sessionId,
          cardId,
          rating: "hard",
        }).ratingEventId;
      });
      measure("undo", () => {
        repository.undoRating({
          commandId: `50000000-0000-4000-8000-${suffix(3)}`,
          sessionId,
          ratingEventId,
        });
      });
    }
    const duePlan = repository.database.connection.prepare(`
      EXPLAIN QUERY PLAN SELECT p.card_id FROM card_progress p
      WHERE p.due_at <= ? AND p.algorithm_id = 'fsrs-6-v1'
      ORDER BY p.due_at, p.card_id
    `).all(now) as { detail: string }[];
    const allowancePlan = repository.database.connection.prepare(`
      EXPLAIN QUERY PLAN SELECT COUNT(*) FROM daily_card_introductions WHERE local_date = ?
    `).all("2026-09-03") as { detail: string }[];
    expect(repository.loadState().cards).toHaveLength(500);
    expect(repository.loadRatingHistory(cardId)).toHaveLength(10_050);
    expect(Object.values(durations).flat()).toHaveLength(200);
    const p95 = Object.fromEntries(Object.entries(durations).map(([operation, operationDurations]) => {
      operationDurations.sort((left, right) => left - right);
      return [operation, operationDurations[Math.floor(operationDurations.length * 0.95) - 1]];
    })) as Record<keyof typeof durations, number>;
    console.info("SQLite mixed-operation p95 (ms)", p95);
    for (const duration of Object.values(p95)) expect(duration).toBeLessThan(500);
    expect(duePlan.some(({ detail }) => /card_progress_due_at/i.test(detail))).toBe(true);
    expect(allowancePlan.some(({ detail }) => /daily_card_introductions_local_date/i.test(detail))).toBe(true);
    expect(repository.database.connection.pragma("integrity_check", { simple: true })).toBe("ok");
    expect(repository.database.connection.pragma("foreign_key_check")).toEqual([]);
  } finally {
    repository.close();
    temporary.cleanup();
  }
});