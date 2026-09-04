import { z } from "zod";
import { sources } from "../dataset/sources";
import type { PersistedStudyDocument } from "../domain/types";

const idSchema = z.string().uuid();
const timestampSchema = z.string().datetime({ offset: true });
const contentSchema = z.string().trim().min(1).max(20_000);
const nonNegativeInteger = z.number().int().nonnegative();
const cefrSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

const ratingCountsSchema = z.object({ hard: nonNegativeInteger, good: nonNegativeInteger, easy: nonNegativeInteger, mastered: nonNegativeInteger });
const cardBase = {
  id: idSchema,
  origin: z.enum(["bundled", "learner"]),
  cefrLevel: cefrSchema.nullable(),
  sourceIds: z.array(z.string().min(1)),
  mastery: z.enum(["learning", "mastered"]),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
};
const wordCardSchema = z.object({ ...cardBase, kind: z.literal("word-explanation"), term: contentSchema, explanation: contentSchema });
const correctionCardSchema = z.object({
  ...cardBase,
  kind: z.literal("phrase-correction"),
  incorrectPhrase: contentSchema,
  correctedPhrase: contentSchema,
  explanation: contentSchema,
  reviewed: z.literal(true),
}).refine((card) => card.incorrectPhrase !== card.correctedPhrase, { path: ["correctedPhrase"], message: "Corrected phrase must differ from the incorrect phrase" });
const cardSchema = z.union([wordCardSchema, correctionCardSchema]);

const ratingEventSchema = z.object({
  id: idSchema,
  sessionId: idSchema,
  cardId: idSchema,
  rating: z.enum(["hard", "good", "easy"]),
  sequence: z.number().int().positive(),
  committedAt: timestampSchema,
  reversedAt: timestampSchema.nullable(),
});
const persistedSessionSchema = z.object({
  id: idSchema,
  status: z.literal("active"),
  startedAt: timestampSchema,
  completedAt: z.null(),
  startingCardIds: z.array(idSchema).min(1).max(500),
  queue: z.array(idSchema).min(1).max(500),
  currentSide: z.enum(["front", "back"]),
  counts: ratingCountsSchema,
  ratingEvents: z.array(ratingEventSchema),
});
const summarySchema = z.object({
  sessionId: idSchema,
  startedAt: timestampSchema,
  completedAt: timestampSchema,
  startingCardCount: nonNegativeInteger,
  counts: ratingCountsSchema,
});

function validateRelationships(document: PersistedStudyDocument, context: z.RefinementCtx): void {
  const knownSourceIds = new Set(sources.map((source) => source.id));
  const cardIds = new Set<string>();
  for (const [index, card] of document.cards.entries()) {
    if (cardIds.has(card.id)) context.addIssue({ code: "custom", path: ["cards", index, "id"], message: "Card ids must be unique" });
    cardIds.add(card.id);
    if (card.origin === "bundled") {
      if (!card.cefrLevel) context.addIssue({ code: "custom", path: ["cards", index, "cefrLevel"], message: "Bundled cards require CEFR" });
      if (card.sourceIds.length === 0 || card.sourceIds.some((id) => !knownSourceIds.has(id))) context.addIssue({ code: "custom", path: ["cards", index, "sourceIds"], message: "Bundled sources must resolve" });
    } else if (card.cefrLevel !== null || card.sourceIds.length > 0 || card.kind !== "word-explanation") {
      context.addIssue({ code: "custom", path: ["cards", index], message: "Learner cards must be word explanations without CEFR or sources" });
    }
  }

  const summaryIds = new Set<string>();
  document.sessionHistory.forEach((summary, index) => {
    if (summaryIds.has(summary.sessionId)) context.addIssue({ code: "custom", path: ["sessionHistory", index, "sessionId"], message: "Summary session ids must be unique" });
    summaryIds.add(summary.sessionId);
  });

  const session = document.activeSession;
  if (!session) return;
  if (new Set(session.startingCardIds).size !== session.startingCardIds.length) context.addIssue({ code: "custom", path: ["activeSession", "startingCardIds"], message: "Starting card ids must be unique" });
  if (new Set(session.queue).size !== session.queue.length) context.addIssue({ code: "custom", path: ["activeSession", "queue"], message: "Queue ids must be unique" });
  for (const id of [...session.startingCardIds, ...session.queue]) if (!cardIds.has(id)) context.addIssue({ code: "custom", path: ["activeSession"], message: `Unknown card id: ${id}` });
  const eventIds = new Set<string>();
  const projected = { hard: 0, good: 0, easy: 0, mastered: 0 };
  session.ratingEvents.forEach((event, index) => {
    if (eventIds.has(event.id) || event.sessionId !== session.id || !cardIds.has(event.cardId)) context.addIssue({ code: "custom", path: ["activeSession", "ratingEvents", index], message: "Invalid rating event relationship" });
    eventIds.add(event.id);
    if (!event.reversedAt) {
      projected[event.rating] += 1;
      if (event.rating === "easy") projected.mastered += 1;
    }
  });
  if (Object.keys(projected).some((key) => projected[key as keyof typeof projected] !== session.counts[key as keyof typeof projected])) context.addIssue({ code: "custom", path: ["activeSession", "counts"], message: "Counts must match non-reversed events" });
}

export const studyDocumentSchema = z.object({
  schemaVersion: z.literal(2),
  seededDatasetVersion: z.string().min(1).nullable(),
  cards: z.array(cardSchema).max(500),
  activeSession: persistedSessionSchema.nullable(),
  sessionHistory: z.array(summarySchema),
}).superRefine(validateRelationships);

const version1CardSchema = z.object({ id: idSchema, front: contentSchema, back: contentSchema, mastery: z.enum(["learning", "mastered"]), createdAt: timestampSchema, updatedAt: timestampSchema });
const version1DocumentSchema = z.object({ schemaVersion: z.literal(1), cards: z.array(version1CardSchema).max(500), activeSession: persistedSessionSchema.nullable(), sessionHistory: z.array(summarySchema) });

export function validateStudyDocument(input: unknown) {
  return studyDocumentSchema.safeParse(input);
}

export function migrateVersion1Document(input: unknown) {
  const parsed = version1DocumentSchema.safeParse(input);
  if (!parsed.success) return parsed;
  return studyDocumentSchema.safeParse({
    schemaVersion: 2,
    seededDatasetVersion: null,
    cards: parsed.data.cards.map((card) => ({
      id: card.id,
      kind: "word-explanation" as const,
      origin: "learner" as const,
      cefrLevel: null,
      sourceIds: [],
      term: card.front,
      explanation: card.back,
      mastery: card.mastery,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
    })),
    activeSession: parsed.data.activeSession,
    sessionHistory: parsed.data.sessionHistory,
  });
}
