import { expect, test } from "@playwright/test";
import { importStudyDocument, learnerWord, resetStudy } from "./helpers/study";

const storageKey = "fluxflash_study_v1";

test("seeds once, retains learner cards, and renders sources locally", async ({ page }) => {
  test.setTimeout(120_000);
  await resetStudy(page.request);
  await page.goto("/");
  const initialIds = (await page.request.get("/api/study/state").then((response) => response.json())).cards.map((card: { id: string }) => card.id);
  await expect(page.getByLabel(`${initialIds.length} cards`)).toBeVisible();
  for (let index = 0; index < 50; index += 1) await page.reload();
  expect((await page.request.get("/api/study/state").then((response) => response.json())).cards.map((card: { id: string }) => card.id)).toEqual(initialIds);

  await page.getByRole("button", { name: /add card/i }).click();
  await page.getByLabel("Mot français").fill("œuvre");
  await page.getByLabel("Explication en français").fill("résultat d'une création");
  await page.getByRole("button", { name: /save card/i }).click();
  await expect(page.getByLabel(`${initialIds.length + 1} cards`)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(`${initialIds.length + 1} cards`)).toBeVisible();
  await expect(page.getByText("œuvre", { exact: true })).toBeVisible();

  await page.route("https://**", (route) => route.abort());
  await page.getByRole("link", { name: /view sources and licenses/i }).click();
  await expect(page.getByRole("heading", { name: "Sources et licences" })).toBeVisible();
  await expect(page.getByText(/CC BY-SA 4.0/).first()).toBeVisible();
});

test("imports version 2 without injecting bundled cards", async ({ page }) => {
  await importStudyDocument(page, {
    schemaVersion: 2,
    seededDatasetVersion: null,
    cards: [learnerWord("00000000-0000-4000-8000-000000000001", "héritage", "ce qui est transmis")],
    activeSession: null,
    sessionHistory: [],
  });
  await expect(page.getByLabel("1 cards")).toBeVisible();
  const migrated = await page.request.get("/api/study/state").then((response) => response.json());
  expect(migrated.cards).toHaveLength(1);
  expect(migrated.cards[0]).toMatchObject({ term: "héritage", origin: "learner" });
});

test("offers explicit recovery and restores a pristine dataset", async ({ page }) => {
  await resetStudy(page.request);
  await page.addInitScript((key) => localStorage.setItem(key, "broken"), storageKey);
  await page.goto("/");
  await expect(page.getByText(/could not be restored/i)).toBeVisible();
  await page.getByRole("button", { name: /start fresh/i }).click();
  await page.getByRole("button", { name: /confirm fresh start/i }).click();
  const restored = await page.request.get("/api/study/state").then((response) => response.json());
  await expect(page.getByLabel(`${restored.cards.length} cards`)).toBeVisible();
});
