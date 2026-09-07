import { z } from "zod";
import { studyDocumentSchema } from "./study-schema";

const commandIdSchema = z.string().uuid();
const timestampSchema = z.string().datetime({ offset: true });
const contentSchema = z.string().trim().min(1).max(20_000);

export const scheduleStateSchema = z.enum(["new", "learning", "review", "relearning"]);

export const fsrsCardStateSchema = z.object({
  state: scheduleStateSchema,
  lastReviewAt: timestampSchema.nullable(),
  stability: z.number().finite().nonnegative(),
  difficulty: z.number().finite().min(0).max(10),
  elapsedDays: z.number().int().nonnegative(),
  scheduledDays: z.number().int().nonnegative(),
  learningSteps: z.number().int().nonnegative(),
  repetitions: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
}).strict();

export const studyPreferencesSchema = z.object({
  dailyNewCardLimit: z.number().int().min(0).max(100),
  timeZone: z.string().trim().min(1).max(100),
  updatedAt: timestampSchema,
}).strict();

export const createCardRequestSchema = z.object({
  commandId: commandIdSchema,
  term: contentSchema,
  explanation: contentSchema,
});

export const startSessionRequestSchema = z.object({ commandId: commandIdSchema });

export const initializePreferencesRequestSchema = z.object({
  commandId: commandIdSchema,
  timeZone: z.string().trim().min(1).max(100),
});

export const updatePreferencesRequestSchema = z.object({
  commandId: commandIdSchema,
  dailyNewCardLimit: z.number().int().min(0).max(100),
});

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
  scheduleState: scheduleStateSchema,
  updatedAt: timestampSchema,
});

export const studyStateResponseSchema = z.object({
  cards: z.array(z.unknown()),
  progress: z.array(progressResponseSchema),
  dueReviewCount: z.number().int().nonnegative(),
  availableNewCount: z.number().int().nonnegative(),
  sessionCardCount: z.number().int().nonnegative(),
  nextReviewAt: timestampSchema.nullable(),
  preferences: studyPreferencesSchema,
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
  cardIds: z.array(commandIdSchema),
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
export type InitializePreferencesRequest = z.infer<typeof initializePreferencesRequestSchema>;
export type UpdatePreferencesRequest = z.infer<typeof updatePreferencesRequestSchema>;
export type RateCardRequest = z.infer<typeof rateCardRequestSchema>;
export type UndoRatingRequest = z.infer<typeof undoRatingRequestSchema>;
export type LegacyImportRequest = z.infer<typeof legacyImportRequestSchema>;
export type FreshStartRequest = z.infer<typeof freshStartRequestSchema>;