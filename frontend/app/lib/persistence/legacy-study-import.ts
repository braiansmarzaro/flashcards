import { validateStudyDocument } from "./study-schema";
import { STUDY_STORAGE_KEY } from "./study-storage";

const IMPORT_COMMAND_KEY = "fluxflash_sqlite_import_command";

export type LegacyImportOutcome = "absent" | "invalid" | "imported" | "retained";

export async function importLegacyStudy(): Promise<LegacyImportOutcome> {
  const raw = window.localStorage.getItem(STUDY_STORAGE_KEY);
  if (raw === null) return "absent";
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return "invalid";
  }
  const parsed = validateStudyDocument(value);
  if (!parsed.success) return "invalid";
  const commandId = window.localStorage.getItem(IMPORT_COMMAND_KEY) ?? crypto.randomUUID();
  window.localStorage.setItem(IMPORT_COMMAND_KEY, commandId);
  const response = await fetch("/api/study/imports/legacy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ commandId, document: parsed.data }),
  });
  if (!response.ok) return "retained";
  const result = await response.json() as { cardIds?: string[]; eventCount?: number; sessionCount?: number; completed?: boolean };
  const expectedIds = parsed.data.cards.map((card) => card.id);
  const expectedEvents = parsed.data.activeSession?.ratingEvents.length ?? 0;
  const expectedSessions = parsed.data.sessionHistory.length + (parsed.data.activeSession ? 1 : 0);
  if (result.completed !== true || JSON.stringify(result.cardIds) !== JSON.stringify(expectedIds)
    || result.eventCount !== expectedEvents || result.sessionCount !== expectedSessions) return "retained";
  window.localStorage.removeItem(STUDY_STORAGE_KEY);
  window.localStorage.removeItem(IMPORT_COMMAND_KEY);
  return "imported";
}