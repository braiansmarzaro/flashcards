import { performance } from "node:perf_hooks";
import { expect, test } from "@playwright/test";
import { FRENCH_DATASET } from "../app/lib/dataset";
import { SqliteStudyRepository } from "../app/lib/server/study-repository-sqlite";
import { createTemporarySqliteDatabase } from "../tests/fixtures/sqlite";
import { createFixedStudyRuntime } from "../tests/fixtures/study-runtime";

test("keeps 95 percent of SQLite actions below 500 ms at target scale", () => {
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
      INSERT INTO card_progress (card_id, mastery, review_count, updated_at) VALUES (?, 'learning', 0, ?)
    `);
    repository.database.connection.transaction(() => {
      for (let index = FRENCH_DATASET.cards.length; index < 500; index += 1) {
        const id = `10000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
        insertCard.run(id, `Question ${index}`, now, now);
        insertProgress.run(id, now);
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
    const durations = Array.from({ length: 200 }, () => {
      const started = performance.now();
      repository.loadState();
      return performance.now() - started;
    }).sort((left, right) => left - right);
    expect(repository.loadState().cards).toHaveLength(500);
    expect(repository.loadRatingHistory(cardId)).toHaveLength(10_000);
    expect(durations[Math.floor(durations.length * 0.95) - 1]).toBeLessThan(500);
  } finally {
    repository.close();
    temporary.cleanup();
  }
});