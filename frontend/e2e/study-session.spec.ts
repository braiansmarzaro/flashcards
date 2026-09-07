import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument, learnerWord, scheduleAllCardsDue } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

const timestamp = "2026-09-03T10:00:00.000Z";

test("completes a mixed-card Hard Good Easy Good session", async ({ page }) => {
  expect.hasAssertions();
  await importStudyDocument(page, {
    schemaVersion: 2,
    seededDatasetVersion: null,
    cards: [
      learnerWord("00000000-0000-4000-8000-000000000001", "éphémère", "qui ne dure que très peu de temps"),
      { id: "00000000-0000-4000-8000-000000000002", kind: "phrase-correction", origin: "bundled", cefrLevel: "B1", sourceIds: ["french-wiktionary-2026-09-01"], incorrectPhrase: "Si j'aurais le temps, je viendrais.", correctedPhrase: "Si j'avais le temps, je viendrais.", explanation: "Après « si », on emploie ici l'imparfait.", reviewed: true, mastery: "learning", createdAt: timestamp, updatedAt: timestamp },
      learnerWord("00000000-0000-4000-8000-000000000003", "œuvre", "résultat d'un travail ou d'une création"),
    ],
    activeSession: null,
    sessionHistory: [],
  });
  scheduleAllCardsDue();
  await page.goto("/study");
  await expect(page.getByText("éphémère", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reveal French explanation" }).click();
  await expect(page.getByText("qui ne dure que très peu de temps", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /hard/i }).click();
  await expect(page.getByText("Si j'aurais le temps, je viendrais.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reveal French correction" }).click();
  await expect(page.getByText("Si j'avais le temps, je viendrais.", { exact: true })).toBeVisible();
  await expect(page.getByText("Après « si », on emploie ici l'imparfait.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /good/i }).click();
  await page.getByRole("button", { name: /easy/i }).click();
  await page.getByRole("button", { name: /good/i }).click();
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await expect(page.getByLabel("Hard: 1")).toBeVisible();
  await expect(page.getByLabel("Good: 2")).toBeVisible();
  await expect(page.getByLabel("Easy: 1")).toBeVisible();
  await expect(page.getByLabel("Mastered: 1")).toBeVisible();
});
