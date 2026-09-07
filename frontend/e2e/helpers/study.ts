import Database from "better-sqlite3";
import { resolve } from "node:path";
import type { APIRequestContext, Page } from "@playwright/test";
import type { PersistedStudyDocument } from "../../app/lib/domain/types";

const storageKey = "fluxflash_study_v1";

export async function resetStudy(request: APIRequestContext): Promise<void> {
  const response = await request.post("/api/study/fresh-start", {
    data: { commandId: crypto.randomUUID(), confirmationToken: "RESET_LOCAL_STUDY_DATA" },
  });
  if (!response.ok()) throw new Error(`Fresh start failed with ${response.status()}`);
}

export async function importStudyDocument(page: Page, document: PersistedStudyDocument): Promise<void> {
  await resetStudy(page.request);
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: storageKey,
    value: JSON.stringify(document),
  });
  await page.goto("/");
  await page.waitForFunction((key) => localStorage.getItem(key) === null, storageKey);
}

export function learnerWord(id: string, term: string, explanation: string) {
  const timestamp = "2026-09-03T10:00:00.000Z";
  return {
    id,
    kind: "word-explanation" as const,
    origin: "learner" as const,
    cefrLevel: null,
    sourceIds: [],
    term,
    explanation,
    mastery: "learning" as const,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function scheduleAllCardsDue(): void {
  const database = new Database(resolve(process.env.FLUXFLASH_DB_PATH ?? "data/study.sqlite"));
  const now = new Date();
  const state = JSON.stringify({
    state: "review",
    lastReviewAt: new Date(now.getTime() - 86_400_000).toISOString(),
    stability: 2.3065,
    difficulty: 2.11810397,
    elapsedDays: 2,
    scheduledDays: 2,
    learningSteps: 0,
    repetitions: 1,
    lapses: 0,
  });
  database.prepare(`
    UPDATE card_progress SET due_at = ?, algorithm_id = 'fsrs-6-v1', algorithm_state = ?
  `).run(now.toISOString(), state);
  database.close();
}