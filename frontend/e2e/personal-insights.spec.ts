import Database from "better-sqlite3";
import { resolve } from "node:path";
import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument, learnerWord, scheduleAllCardsDue } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

function retainedRows() {
  const database = new Database(resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite"));
  const snapshot = {
    ratings: database.prepare("SELECT * FROM rating_events ORDER BY id").all(),
    progress: database.prepare("SELECT * FROM card_progress ORDER BY card_id").all(),
    queues: database.prepare("SELECT * FROM session_queue ORDER BY session_id, position").all(),
    preferences: database.prepare("SELECT * FROM study_preferences ORDER BY id").all(),
    sessions: database.prepare("SELECT * FROM study_sessions ORDER BY id").all(),
  };
  database.close();
  return snapshot;
}

test("opens read-only insights, preserves a session, and refreshes after rating and undo", async ({ page }) => {
  expect.hasAssertions();
  const card = learnerWord("00000000-0000-4000-8000-000000000001", "Question", "Concealed answer");
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards: [card], activeSession: null, sessionHistory: [] });
  scheduleAllCardsDue();

  await page.goto("/study");
  await expect(page.getByText("1 remaining")).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: /view personal insights/i }).click();
  await expect(page.getByRole("heading", { name: /personal insights/i })).toBeVisible();
  await expect(page.getByText(/no review activity in the last 30 days/i)).toBeVisible();
  const beforeReads = retainedRows();
  await page.reload();
  await expect(page.getByRole("heading", { name: /personal insights/i })).toBeVisible();
  expect(retainedRows()).toEqual(beforeReads);

  await page.getByRole("link", { name: /back to collection/i }).click();
  await page.goto("/study");
  await expect(page.getByText("1 remaining")).toBeVisible();
  const ratingResponse = page.waitForResponse((response) => response.url().includes("/ratings") && response.request().method() === "POST");
  await page.getByRole("button", { name: /hard/i }).click();
  expect((await ratingResponse).status()).toBe(200);
  await page.goto("/insights");
  await expect(page.getByText("1 reviews").first()).toBeVisible();
  await expect(page.getByText("0%").first()).toBeVisible();
  await expect(page.getByText("Concealed answer")).not.toBeVisible();

  await page.goto("/study");
  const undoResponse = page.waitForResponse((response) => response.url().endsWith("/undo") && response.request().method() === "POST");
  await page.getByRole("button", { name: /undo/i }).click();
  expect((await undoResponse).status()).toBe(200);
  await page.goto("/insights");
  await expect(page.getByText(/no review activity in the last 30 days/i)).toBeVisible();

  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});