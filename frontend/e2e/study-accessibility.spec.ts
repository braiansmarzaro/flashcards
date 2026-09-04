import { expect, test } from "@playwright/test";
import { importStudyDocument } from "./helpers/study";

test("supports keyboard-only reduced-motion correction study at 320 pixels", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 720 });
  const timestamp = "2026-09-03T10:00:00.000Z";
  const card = { id: "00000000-0000-4000-8000-000000000001", kind: "phrase-correction" as const, origin: "bundled" as const, cefrLevel: "C2" as const, sourceIds: ["french-wiktionary-2026-09-01"], incorrectPhrase: "Unmotfrançaistrèslongquinedoitpasdéplacerlescontrôles est incorrect.", correctedPhrase: "Cette très longue phrase française est correcte.", explanation: "```text\nUne explication en français qui reste lisible sans mouvement ni débordement horizontal.\n```", reviewed: true as const, mastery: "learning" as const, createdAt: timestamp, updatedAt: timestamp };
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards: [card], activeSession: null, sessionHistory: [] });
  await page.goto("/study");
  await expect(page.getByRole("button", { name: /reveal french correction/i })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByText("Cette très longue phrase française est correcte.", { exact: true })).toBeVisible();
  await page.keyboard.press("2");
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
