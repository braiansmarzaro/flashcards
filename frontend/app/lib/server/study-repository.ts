import type { Card, PersistedStudyDocument } from "../domain/types";
import type {
  CreateCardCommand,
  FreshStartCommand,
  LegacyImportCommand,
  RateCardCommand,
  StartSessionCommand,
  StudySessionState,
  StudyState,
  UndoRatingCommand,
  PersistedRatingEvent,
} from "../persistence/types";

export interface RatingMutationResult {
  state: StudyState;
  session: StudySessionState;
  ratingEventId: string;
  undoExpiresAt: string;
}

export interface UndoMutationResult {
  state: StudyState;
  session: StudySessionState;
  ratingEventId: string;
}

export interface LegacyImportResult {
  cardIds: string[];
  eventCount: number;
  sessionCount: number;
  completed: true;
}

export interface StudyRepository {
  loadState(): StudyState;
  createCard(command: CreateCardCommand): Card;
  startSession(command: StartSessionCommand): StudyState;
  rateCard(command: RateCardCommand): RatingMutationResult;
  undoRating(command: UndoRatingCommand): UndoMutationResult;
  loadRatingHistory(cardId: string): PersistedRatingEvent[];
  importLegacy(command: LegacyImportCommand): LegacyImportResult;
  freshStart(command: FreshStartCommand): StudyState;
  readLegacyDocument?(): PersistedStudyDocument | null;
  close(): void;
}