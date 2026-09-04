import { z } from "zod";
import { studyDocumentSchema } from "./study-schema";

const commandIdSchema = z.string().uuid();
const timestampSchema = z.string().datetime({ offset: true });
const contentSchema = z.string().trim().min(1).max(20_000);

export const createCardRequestSchema = z.object({
  commandId: commandIdSchema,
  term: contentSchema,
  explanation: contentSchema,
});

export const startSessionRequestSchema = z.object({ commandId: commandIdSchema });

export const rateCardRequestSchema = z.object({
  commandId: commandIdSchema,
  cardId: commandIdSchema,
  rating: z.enum(["hard", "good", "easy"]),
});

export const undoRatingRequestSchema = z.object({
  commandId: commandIdSchema,
  ratingEventId: commandIdSchema,
});

export const legacyImportRequestSchema = z.object({
  commandId: commandIdSchema,
  document: studyDocumentSchema,
});

export const freshStartRequestSchema = z.object({
  commandId: commandIdSchema,
  confirmationToken: z.string().min(1).max(200),
});

export const progressResponseSchema = z.object({
  cardId: commandIdSchema,
  mastery: z.enum(["learning", "mastered"]),
  lastRating: z.enum(["hard", "good", "easy"]).nullable(),
  lastRatedAt: timestampSchema.nullable(),
  elapsedSinceLastRatingMs: z.number().int().nonnegative().nullable(),
  reviewCount: z.number().int().nonnegative(),
  dueAt: timestampSchema.nullable(),
  algorithmId: z.string().min(1).nullable(),
  algorithmState: z.unknown(),
  updatedAt: timestampSchema,
});

export const studyStateResponseSchema = z.object({
  cards: z.array(z.unknown()).max(500),
  progress: z.array(progressResponseSchema).max(500),
  dueCardCount: z.number().int().nonnegative(),
  activeSession: z.unknown().nullable(),
  latestCompletedSummary: z.unknown().nullable(),
  serverNow: timestampSchema,
  legacyImportEligible: z.boolean(),
});

export const mutationResponseSchema = z.object({
  state: studyStateResponseSchema,
  serverNow: timestampSchema,
  undoExpiresAt: timestampSchema.nullable().optional(),
});

export const importResponseSchema = z.object({
  cardIds: z.array(commandIdSchema).max(500),
  eventCount: z.number().int().nonnegative(),
  sessionCount: z.number().int().nonnegative(),
  completed: z.literal(true),
});

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    issues: z.array(z.object({ path: z.string(), message: z.string() })),
  }),
  state: studyStateResponseSchema.nullable().optional(),
});

export type CreateCardRequest = z.infer<typeof createCardRequestSchema>;
export type StartSessionRequest = z.infer<typeof startSessionRequestSchema>;
export type RateCardRequest = z.infer<typeof rateCardRequestSchema>;
export type UndoRatingRequest = z.infer<typeof undoRatingRequestSchema>;
export type LegacyImportRequest = z.infer<typeof legacyImportRequestSchema>;
export type FreshStartRequest = z.infer<typeof freshStartRequestSchema>;