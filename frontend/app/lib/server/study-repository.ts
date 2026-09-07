import type { Card, PersistedStudyDocument } from "../domain/types";
import type { PersonalInsightFacts } from "../domain/personal-insights";
import type {
  CreateCardCommand,
  FreshStartCommand,
  InitializePreferencesCommand,
  LegacyImportCommand,
  RateCardCommand,
  StartSessionCommand,
  StudySessionState,
  StudyState,
  UpdatePreferencesCommand,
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
  loadPersonalInsightFacts(): PersonalInsightFacts;
  createCard(command: CreateCardCommand): Card;
  startSession(command: StartSessionCommand): StudyState;
  initializePreferences(command: InitializePreferencesCommand): StudyState;
  updatePreferences(command: UpdatePreferencesCommand): StudyState;
  rateCard(command: RateCardCommand): RatingMutationResult;
  undoRating(command: UndoRatingCommand): UndoMutationResult;
  loadRatingHistory(cardId: string): PersistedRatingEvent[];
  importLegacy(command: LegacyImportCommand): LegacyImportResult;
  freshStart(command: FreshStartCommand): StudyState;
  readLegacyDocument?(): PersistedStudyDocument | null;
  close(): void;
}