import Database from "better-sqlite3";
import { resolve } from "node:path";
import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("supports keyboard-only reduced-motion correction study at 320 pixels", async ({ page }) => {
  expect.hasAssertions();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(() => Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined }));
  const timestamp = "2026-09-03T10:00:00.000Z";
  const card = { id: "00000000-0000-4000-8000-000000000001", kind: "phrase-correction" as const, origin: "bundled" as const, cefrLevel: "C2" as const, sourceIds: ["french-wiktionary-2026-09-01"], incorrectPhrase: "Unmotfrançaistrèslongquinedoitpasdéplacerlescontrôles est incorrect.", correctedPhrase: "Cette très longue phrase française est correcte.", explanation: "```text\nUne explication en français qui reste lisible sans mouvement ni débordement horizontal.\n```", reviewed: true as const, mastery: "learning" as const, createdAt: timestamp, updatedAt: timestamp };
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards: [card], activeSession: null, sessionHistory: [] });
  const database = new Database(resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite"));
  database.prepare(`
    UPDATE card_progress SET due_at = ?, algorithm_id = 'fsrs-6-v1', algorithm_state = ? WHERE card_id = ?
  `).run(new Date().toISOString(), JSON.stringify({
    state: "review", lastReviewAt: new Date(Date.now() - 86_400_000).toISOString(), stability: 2.3065,
    difficulty: 2.11810397, elapsedDays: 2, scheduledDays: 2, learningSteps: 0, repetitions: 1, lapses: 0,
  }), card.id);
  database.close();
  await page.goto("/study");
  await expect(page.getByRole("button", { name: /reveal french correction/i })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByText("Cette très longue phrase française est correcte.", { exact: true })).toBeVisible();
  await page.keyboard.press("2");
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
