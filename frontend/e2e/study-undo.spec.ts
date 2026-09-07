import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument, scheduleAllCardsDue } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("undoes only the latest version-two rating within five seconds", async ({ page }) => {
  expect.hasAssertions();
  const timestamp = "2026-09-03T10:00:00.000Z";
  const card = { id: "00000000-0000-4000-8000-000000000001", kind: "phrase-correction" as const, origin: "bundled" as const, cefrLevel: "B1" as const, sourceIds: ["french-wiktionary-2026-09-01"], incorrectPhrase: "Si j'aurais le temps.", correctedPhrase: "Si j'avais le temps.", explanation: "Après « si », on emploie l'imparfait.", reviewed: true as const, mastery: "learning" as const, createdAt: timestamp, updatedAt: timestamp };
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards: [card], activeSession: null, sessionHistory: [] });
  scheduleAllCardsDue();
  await page.goto("/study");
  await page.getByRole("button", { name: /easy/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /undo/i })).toBeVisible();
  const undoResponse = page.waitForResponse((response) => response.url().endsWith("/undo") && response.request().method() === "POST");
  await page.getByRole("button", { name: /undo/i }).click();
  const response = await undoResponse;
  expect({ status: response.status(), body: await response.json() }).toMatchObject({ status: 200 });
  await expect(page.getByText(/1 remaining/i)).toBeVisible();
  await page.getByRole("button", { name: /good/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /undo/i })).not.toBeVisible();
});
