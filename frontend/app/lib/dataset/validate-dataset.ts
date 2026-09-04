import type { Card, CefrLevel } from "../domain/types";
import type { DatasetIssue, DatasetRelease, DatasetValidationResult } from "./types";

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function https(value: unknown): value is string {
  if (!text(value)) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function validateDataset(input: unknown): DatasetValidationResult {
  const issues: DatasetIssue[] = [];
  if (!input || typeof input !== "object") return { valid: false, issues: [{ path: "", message: "Dataset must be an object" }] };
  const dataset = input as DatasetRelease;
  if (!text(dataset.datasetVersion)) issues.push({ path: "datasetVersion", message: "Dataset version is required" });
  if (!text(dataset.licenseNotice)) issues.push({ path: "licenseNotice", message: "License notice is required" });
  if (!text(dataset.modificationNotice)) issues.push({ path: "modificationNotice", message: "Modification notice is required" });

  const sources = Array.isArray(dataset.sources) ? dataset.sources : [];
  const sourceIds = new Set<string>();
  sources.forEach((source, index) => {
    if (!text(source.id) || sourceIds.has(source.id)) issues.push({ path: `sources.${index}.id`, message: "Source id must be present and unique" });
    sourceIds.add(source.id);
    for (const field of ["title", "creator", "licenseName", "attributionText"] as const) {
      if (!text(source[field])) issues.push({ path: `sources.${index}.${field}`, message: `${field} is required` });
    }
    if (!https(source.sourceUrl)) issues.push({ path: `sources.${index}.sourceUrl`, message: "Source URL must use HTTPS" });
    if (!https(source.licenseUrl)) issues.push({ path: `sources.${index}.licenseUrl`, message: "License URL must use HTTPS" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(source.snapshotDate)) issues.push({ path: `sources.${index}.snapshotDate`, message: "Snapshot date must be ISO format" });
    if (typeof source.modified !== "boolean") issues.push({ path: `sources.${index}.modified`, message: "Modification status is required" });
  });

  const cards = Array.isArray(dataset.cards) ? dataset.cards : [];
  if (cards.length < 60) issues.push({ path: "cards", message: "At least 60 cards are required" });
  const cardIds = new Set<string>();
  const counts = Object.fromEntries(LEVELS.map((level) => [level, 0])) as Record<CefrLevel, number>;
  const kinds = new Set<string>();
  cards.forEach((card, index) => {
    if (!UUID.test(card.id) || cardIds.has(card.id)) issues.push({ path: `cards.${index}.id`, message: "Card id must be a unique UUID" });
    cardIds.add(card.id);
    if (card.origin !== "bundled") issues.push({ path: `cards.${index}.origin`, message: "Dataset cards must be bundled" });
    if (!LEVELS.includes(card.cefrLevel as CefrLevel)) issues.push({ path: `cards.${index}.cefrLevel`, message: "A valid CEFR level is required" });
    else counts[card.cefrLevel as CefrLevel] += 1;
    kinds.add(card.kind);
    if (!Array.isArray(card.sourceIds) || card.sourceIds.length === 0) issues.push({ path: `cards.${index}.sourceIds`, message: "At least one source is required" });
    else card.sourceIds.forEach((sourceId, sourceIndex) => {
      if (!sourceIds.has(sourceId)) issues.push({ path: `cards.${index}.sourceIds.${sourceIndex}`, message: "Source does not resolve" });
    });
    if (card.kind === "word-explanation") {
      if (!text(card.term)) issues.push({ path: `cards.${index}.term`, message: "Term is required" });
      if (!text(card.explanation)) issues.push({ path: `cards.${index}.explanation`, message: "Explanation is required" });
    } else if (card.kind === "phrase-correction") {
      if (!text(card.incorrectPhrase)) issues.push({ path: `cards.${index}.incorrectPhrase`, message: "Incorrect phrase is required" });
      if (!text(card.correctedPhrase) || card.correctedPhrase.trim() === card.incorrectPhrase?.trim()) issues.push({ path: `cards.${index}.correctedPhrase`, message: "A distinct correction is required" });
      if (!text(card.explanation)) issues.push({ path: `cards.${index}.explanation`, message: "Explanation is required" });
      if (card.reviewed !== true) issues.push({ path: `cards.${index}.reviewed`, message: "Editorial review is required" });
    } else {
      issues.push({ path: `cards.${index}.kind`, message: "Unknown card kind" });
    }
  });
  LEVELS.forEach((level) => {
    if (counts[level] < 10) issues.push({ path: `cards.${level}`, message: `At least 10 ${level} cards are required` });
  });
  for (const kind of ["word-explanation", "phrase-correction"]) {
    if (!kinds.has(kind)) issues.push({ path: "cards", message: `Missing ${kind} cards` });
  }

  return issues.length > 0 ? { valid: false, issues } : { valid: true, dataset };
}

export function assertValidDataset(input: unknown): DatasetRelease {
  const result = validateDataset(input);
  if (!result.valid) throw new Error(result.issues.map((issue) => `${issue.path}: ${issue.message}`).join("\n"));
  return result.dataset;
}

export function cloneBundledCards(cards: Card[]): Card[] {
  return cards.map((card) => ({ ...card, sourceIds: [...card.sourceIds] }));
}