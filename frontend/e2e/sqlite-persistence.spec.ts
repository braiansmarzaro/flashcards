import { expect, test } from "@playwright/test";

test("serves durable study state and keeps collection usable", async ({ page }) => {
  const stateResponse = await page.request.get("/api/study/state");
  expect(stateResponse.ok()).toBe(true);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /FluxFlash/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start study" })).toBeVisible();
});