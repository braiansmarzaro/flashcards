import { FRENCH_DATASET } from "../dataset";
import { cloneBundledCards } from "../dataset/validate-dataset";
import type { PersistedStudyDocument } from "../domain/types";
import { migrateVersion1Document, validateStudyDocument } from "./study-schema";
import type { LoadStudyResult, SaveStudyResult, ValidationIssue } from "./types";

export const STUDY_STORAGE_KEY = "fluxflash_study_v1";

export function initializeStudyDocument(): PersistedStudyDocument {
  return {
    schemaVersion: 2,
    seededDatasetVersion: FRENCH_DATASET.datasetVersion,
    cards: cloneBundledCards(FRENCH_DATASET.cards),
    activeSession: null,
    sessionHistory: [],
  };
}

export const EMPTY_STUDY_DOCUMENT = initializeStudyDocument();

function issueList(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): ValidationIssue[] {
  return error.issues.map((issue) => ({ path: issue.path.map(String).join("."), message: issue.message }));
}

function storageUnavailable(error: unknown): string {
  return error instanceof Error ? error.name : "StorageUnavailable";
}

function writeDocument(document: PersistedStudyDocument): SaveStudyResult {
  if (typeof window === "undefined") return { status: "unavailable", reason: "BrowserStorageUnavailable" };
  try {
    window.localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(document));
    return { status: "saved" };
  } catch (error) {
    return { status: "unavailable", reason: storageUnavailable(error) };
  }
}

export function loadStudyDocument(): LoadStudyResult {
  if (typeof window === "undefined") return { status: "unavailable", reason: "BrowserStorageUnavailable" };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STUDY_STORAGE_KEY);
  } catch (error) {
    return { status: "unavailable", reason: storageUnavailable(error) };
  }
  if (raw === null) return { status: "empty" };

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { status: "invalid", raw, issues: [{ path: "", message: "Stored data is not valid JSON" }] };
  }
  if (!value || typeof value !== "object" || !("schemaVersion" in value)) return { status: "invalid", raw, issues: [{ path: "schemaVersion", message: "Schema version is required" }] };
  if (value.schemaVersion === 1) {
    const migrated = migrateVersion1Document(value);
    if (!migrated.success) return { status: "invalid", raw, issues: issueList(migrated.error) };
    const saved = writeDocument(migrated.data);
    if (saved.status === "unavailable") return saved;
    if (saved.status === "invalid") return { ...saved, raw };
    return { status: "migrated", document: migrated.data };
  }
  if (value.schemaVersion !== 2) return { status: "unsupported-version", raw };

  const parsed = validateStudyDocument(value);
  if (!parsed.success) return { status: "invalid", raw, issues: issueList(parsed.error) };
  return { status: "ready", document: parsed.data };
}

export function saveStudyDocument(document: PersistedStudyDocument): SaveStudyResult {
  const parsed = validateStudyDocument(document);
  if (!parsed.success) return { status: "invalid", issues: issueList(parsed.error) };
  return writeDocument(parsed.data);
}

export function clearAndInitialize(): SaveStudyResult {
  return saveStudyDocument(initializeStudyDocument());
}
