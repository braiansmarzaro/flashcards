import { expect, test } from "@playwright/test";

test("keeps the collection available after legacy migration checks", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /FluxFlash/i })).toBeVisible();
  const state = await page.request.get("/api/study/state");
  expect(state.ok()).toBe(true);
});