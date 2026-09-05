import Database from "better-sqlite3";
import { resolve } from "node:path";
import { expect as playwrightExpect, test } from "@playwright/test";
import { resetStudy } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("enforces the daily New-card limit across reload and local days", async ({ page }) => {
  expect.hasAssertions();
  await resetStudy(page.request);
  const databasePath = resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite");
  const database = new Database(databasePath);
  database.exec("DELETE FROM cards");
  for (const term of ["new-one", "new-two", "new-three", "new-four"]) {
    const response = await page.request.post("/api/study/cards", {
      data: { commandId: crypto.randomUUID(), term, explanation: `${term} answer` },
    });
    expect(response.ok()).toBe(true);
  }
  const preference = await page.request.put("/api/study/preferences", {
    data: { commandId: crypto.randomUUID(), dailyNewCardLimit: 2 },
  });
  expect(preference.ok()).toBe(true);

  await page.goto("/");
  await expect(page.getByText("2 New available")).toBeVisible();
  await page.goto("/study");
  for (let index = 0; index < 2; index += 1) {
    await page.getByRole("button", { name: "Reveal French explanation" }).click();
    await page.getByRole("button", { name: /good/i }).click();
  }
  await expect(page.getByRole("heading", { name: /session complete/i })).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("0 New available")).toBeVisible();
  await page.reload();
  await expect(page.getByText("0 New available")).toBeVisible();

  database.prepare("UPDATE daily_card_introductions SET local_date = '2026-09-03'").run();
  database.close();
  await page.reload();
  await expect(page.getByText("2 New available")).toBeVisible();
});