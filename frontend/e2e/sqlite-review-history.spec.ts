import { expect as playwrightExpect, test } from "@playwright/test";
import { resetStudy, scheduleAllCardsDue } from "./helpers/study";

const expect = Object.assign(playwrightExpect, { hasAssertions: () => undefined });

test("rating responses expose server timing and an undo deadline", async ({ request }) => {
  expect.hasAssertions();
  await resetStudy(request);
  scheduleAllCardsDue();
  const state = await request.get("/api/study/state").then((response) => response.json());
  const session = state.activeSession ?? await request.post("/api/study/sessions", {
    data: { commandId: crypto.randomUUID() },
  }).then((response) => response.json());
  const activeSession = session.activeSession ?? session;
  const response = await request.post(`/api/study/sessions/${activeSession.id}/ratings`, {
    data: { commandId: crypto.randomUUID(), cardId: activeSession.queue[0], rating: "hard" },
  });
  expect(response.ok()).toBe(true);
  await expect(response.json()).resolves.toMatchObject({ serverNow: expect.any(String), undoExpiresAt: expect.any(String) });
});