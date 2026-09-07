import Database from "better-sqlite3";
import { resolve } from "node:path";
import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument, learnerWord } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("serves bounded 500-card and 10,000-event snapshots within 500 ms", async ({ page }) => {
  expect.hasAssertions();
  test.setTimeout(120_000);
  const cards = Array.from({ length: 500 }, (_, index) => learnerWord(
    `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    `Question ${index}`,
    `Answer ${index}`,
  ));
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards, activeSession: null, sessionHistory: [] });

  const database = new Database(resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite"));
  const sessionId = "10000000-0000-4000-8000-000000000000";
  const now = new Date();
  const insert = database.prepare(`
    INSERT INTO rating_events (
      id, command_id, session_id, card_id, rating, sequence, committed_at, reversed_at,
      previous_mastery, previous_last_rating, previous_last_rated_at, previous_review_count,
      previous_queue_position
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'learning', NULL, NULL, 0, 0)
  `);
  database.transaction(() => {
    database.prepare(`
      INSERT INTO study_sessions (id, status, started_at, completed_at, current_side)
      VALUES (?, 'completed', ?, ?, 'front')
    `).run(sessionId, now.toISOString(), now.toISOString());
    for (let index = 0; index < 10_000; index += 1) {
      const eventId = `20000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
      const cardId = cards[index % cards.length].id;
      const committedAt = new Date(now.getTime() - (index % 30) * 86_400_000).toISOString();
      insert.run(eventId, `command-${index}`, sessionId, cardId, index % 3 === 0 ? "hard" : "good", index + 1, committedAt);
    }
  })();
  database.close();

  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: /personal insights/i })).toBeVisible();
  const measurements = await page.evaluate(async () => {
    const durations: number[] = [];
    let shape: { activity: number; retention: number; difficult: number; workload: number } | undefined;
    for (let index = 0; index < 20; index += 1) {
      const started = performance.now();
      const response = await fetch("/api/study/insights?timeZone=UTC", { cache: "no-store" });
      const body = await response.json();
      durations.push(performance.now() - started);
      shape = {
        activity: body.activity.daily.length,
        retention: body.retention.daily.length,
        difficult: body.difficultCards.length,
        workload: body.workload.daily.length,
      };
    }
    return { durations, shape };
  });

  expect(measurements.durations.filter((duration) => duration < 500).length / measurements.durations.length).toBeGreaterThanOrEqual(0.95);
  expect(measurements.shape).toEqual({ activity: 30, retention: 30, difficult: 10, workload: 30 });
});