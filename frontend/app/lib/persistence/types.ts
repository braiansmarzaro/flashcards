import type {
  Card,
  Mastery,
  PersistedStudyDocument,
  Rating,
  RatingCounts,
  SessionSummary,
} from "../domain/types";
import type { ScheduleState } from "../domain/spaced-repetition";

export interface ValidationIssue {
  path: string;
  message: string;
}

export type LoadStudyResult =
  | { status: "ready"; document: PersistedStudyDocument }
  | { status: "migrated"; document: PersistedStudyDocument }
  | { status: "empty" }
  | { status: "unsupported-version"; raw: string }
  | { status: "invalid"; raw: string; issues: ValidationIssue[] }
  | { status: "unavailable"; reason: string };

export type SaveStudyResult =
  | { status: "saved" }
  | { status: "invalid"; issues: ValidationIssue[] }
  | { status: "unavailable"; reason: string };

export interface StudyStorage {
  load: () => LoadStudyResult;
  save: (document: PersistedStudyDocument) => SaveStudyResult;
  clearAndInitialize: () => SaveStudyResult;
}

export interface CardProgress {
  cardId: string;
  mastery: Mastery;
  lastRating: Rating | null;
  lastRatedAt: string | null;
  elapsedSinceLastRatingMs: number | null;
  reviewCount: number;
  dueAt: string | null;
  algorithmId: string | null;
  scheduleState: ScheduleState;
  updatedAt: string;
}

export interface StudyPreferences {
  dailyNewCardLimit: number;
  timeZone: string;
  updatedAt: string;
}

export interface DailyIntroduction {
  cardId: string;
  localDate: string;
  introducedAt: string;
  sessionId: string;
}

export interface PersistedRatingEvent {
  id: string;
  commandId: string;
  sessionId: string;
  cardId: string;
  rating: Rating;
  sequence: number;
  committedAt: string;
  reversedAt: string | null;
  previousMastery: Mastery;
  previousLastRating: Rating | null;
  previousLastRatedAt: string | null;
  previousReviewCount: number;
  previousQueuePosition: number;
  previousDueAt: string | null;
  previousAlgorithmId: string | null;
  previousAlgorithmState: unknown;
}

export interface StudySessionState {
  id: string;
  status: "active" | "completed";
  startedAt: string;
  completedAt: string | null;
  currentSide: "front" | "back";
  startingCardIds: string[];
  queue: string[];
  counts: RatingCounts;
  currentCard: Card | null;
  previews: Card[];
  undo: { ratingEventId: string; expiresAt: string } | null;
}

export interface StudyState {
  cards: Card[];
  progress: CardProgress[];
  dueReviewCount: number;
  availableNewCount: number;
  sessionCardCount: number;
  nextReviewAt: string | null;
  preferences: StudyPreferences;
  /** @deprecated Use sessionCardCount. */
  dueCardCount: number;
  activeSession: StudySessionState | null;
  latestCompletedSummary: SessionSummary | null;
  serverNow: string;
  legacyImportEligible: boolean;
}

export interface MutationCommand {
  commandId: string;
  operation: "create-card" | "start-session" | "rate-card" | "undo-rating" | "legacy-import" | "fresh-start" | "initialize-preferences" | "update-preferences";
  payloadFingerprint: string;
}

export type RecoveryState =
  | { status: "ready" }
  | { status: "recovery"; confirmationToken: string }
  | { status: "unavailable"; reason: string };

export interface CreateCardCommand {
  commandId: string;
  term: string;
  explanation: string;
}

export interface StartSessionCommand {
  commandId: string;
}

export interface InitializePreferencesCommand {
  commandId: string;
  timeZone: string;
}

export interface UpdatePreferencesCommand {
  commandId: string;
  dailyNewCardLimit: number;
}

export interface RateCardCommand {
  commandId: string;
  sessionId: string;
  cardId: string;
  rating: Rating;
}

export interface UndoRatingCommand {
  commandId: string;
  sessionId: string;
  ratingEventId: string;
}

export interface LegacyImportCommand {
  commandId: string;
  document: PersistedStudyDocument;
}

export interface FreshStartCommand {
  commandId: string;
  confirmationToken: string;
}