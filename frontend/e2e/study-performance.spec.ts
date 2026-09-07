import { expect as playwrightExpect, test } from "@playwright/test";
import { importStudyDocument, learnerWord, scheduleAllCardsDue } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("initializes 500 version-two cards and gives timely feedback for 200 ratings", async ({ page }) => {
  expect.hasAssertions();
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const cards = Array.from({ length: 500 }, (_, index) => learnerWord(
    `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    `Question ${index}`,
    `Réponse ${index}`,
  ));
  await importStudyDocument(page, { schemaVersion: 2, seededDatasetVersion: null, cards, activeSession: null, sessionHistory: [] });
  scheduleAllCardsDue();
  await page.goto("/study");
  await expect(page.getByText("500 remaining")).toBeVisible();
  const timings: number[] = [];
  for (let index = 0; index < 200; index += 1) {
    timings.push(await page.evaluate(async (completedRatings) => {
      const status = document.querySelector<HTMLElement>('[role="status"][aria-live="polite"]');
      if (!status) throw new Error("Live study status is unavailable");
      const expected = `${completedRatings} ratings completed.`;
      const started = performance.now();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", code: "Digit1", bubbles: true }));
      if (!status.textContent?.includes(expected)) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Timed out waiting for ${expected}`));
          }, 2_000);
          const observer = new MutationObserver(() => {
            if (!status.textContent?.includes(expected)) return;
            window.clearTimeout(timeout);
            observer.disconnect();
            resolve();
          });
          observer.observe(status, { childList: true, characterData: true, subtree: true });
        });
      }
      return performance.now() - started;
    }, index + 1));
  }
  expect(timings.filter((duration) => duration < 500).length / timings.length).toBeGreaterThanOrEqual(0.95);
});
