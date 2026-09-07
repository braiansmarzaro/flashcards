import Database from "better-sqlite3";
import { resolve } from "node:path";
import { expect as playwrightExpect, test } from "@playwright/test";
import { resetStudy } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

function reviewState(lastReviewAt: string) {
  return {
    state: "review",
    lastReviewAt,
    stability: 2.3065,
    difficulty: 2.11810397,
    elapsedDays: 2,
    scheduledDays: 2,
    learningSteps: 0,
    repetitions: 1,
    lapses: 0,
  };
}

test("restores a completed rating and recovers safely from a corrupt schedule", async ({ page }) => {
  expect.hasAssertions();
  await resetStudy(page.request);
  const created = await page.request.post("/api/study/cards", {
    data: { commandId: crypto.randomUUID(), term: "recovery-term", explanation: "recovery answer" },
  });
  expect(created.ok()).toBe(true);
  const card = await created.json() as { id: string };
  await page.request.put("/api/study/preferences", {
    data: { commandId: crypto.randomUUID(), dailyNewCardLimit: 0 },
  });

  const databasePath = resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite");
  const database = new Database(databasePath);
  const now = new Date();
  database.prepare(`
    UPDATE card_progress SET due_at = ?, algorithm_id = 'fsrs-6-v1', algorithm_state = ? WHERE card_id = ?
  `).run(now.toISOString(), JSON.stringify(reviewState(new Date(now.getTime() - 86_400_000).toISOString())), card.id);
  database.close();

  await page.goto("/study");
  await page.getByRole("button", { name: "Reveal French explanation" }).click();
  await page.getByRole("button", { name: /good/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await expect(page.locator("time[datetime]")).toContainText(/next review/i);

  await page.getByRole("button", { name: /undo last rating/i }).click();
  await expect(page.getByText("recovery-term", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reveal French explanation" }).click();
  await page.getByRole("button", { name: /good/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /you are caught up/i })).toBeVisible();
  await expect(page.locator("time[datetime]")).toContainText(/next review/i);

  const corruptDatabase = new Database(databasePath);
  corruptDatabase.prepare("UPDATE card_progress SET algorithm_state = '{corrupt' WHERE card_id = ?").run(card.id);
  corruptDatabase.close();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /cards unavailable/i })).toBeVisible();
  await page.getByRole("button", { name: /start fresh/i }).click();
  await page.getByRole("button", { name: /confirm fresh start/i }).click();
  await expect(page.getByRole("link", { name: /start study/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /cards unavailable/i })).toBeHidden();
});