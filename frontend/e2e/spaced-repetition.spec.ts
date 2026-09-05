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

test("reviews only due cards and retains the next schedule after reload", async ({ page }) => {
  expect.hasAssertions();
  await resetStudy(page.request);
  const database = new Database(resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite"));
  database.exec("DELETE FROM cards");
  const createCard = async (term: string) => {
    const response = await page.request.post("/api/study/cards", {
      data: { commandId: crypto.randomUUID(), term, explanation: `${term} answer` },
    });
    return await response.json() as { id: string };
  };
  const due = await createCard("due-card");
  const future = await createCard("future-card");
  await createCard("new-card");
  await page.request.put("/api/study/preferences", {
    data: { commandId: crypto.randomUUID(), dailyNewCardLimit: 0 },
  });
  const now = Date.now();
  const update = database.prepare(`
    UPDATE card_progress SET due_at = ?, algorithm_id = 'fsrs-6-v1', algorithm_state = ? WHERE card_id = ?
  `);
  update.run(new Date(now - 60_000).toISOString(), JSON.stringify(reviewState(new Date(now - 86_400_000).toISOString())), due.id);
  update.run(new Date(now + 86_400_000).toISOString(), JSON.stringify(reviewState(new Date(now - 86_400_000).toISOString())), future.id);
  database.close();

  await page.goto("/study");
  await expect(page.getByText("due-card", { exact: true })).toBeVisible();
  await expect(page.getByText("future-card", { exact: true })).toBeHidden();
  await expect(page.getByText("new-card", { exact: true })).toBeHidden();

  await page.getByRole("button", { name: "Reveal French explanation" }).click();
  await page.getByRole("button", { name: /hard/i }).click();
  await expect(page.getByText("due-card", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reveal French explanation" }).click();
  await page.getByRole("button", { name: /good/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: /you are caught up/i })).toBeVisible();
  await expect(page.locator("time[datetime]")).toContainText(/next review/i);
});