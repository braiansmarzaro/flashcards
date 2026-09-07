import { projectActivityInsights } from "../domain/activity-insights";
import { projectDifficultCardInsights } from "../domain/difficult-card-insights";
import { validateInsightTimeZone } from "../domain/insight-time";
import { projectRetentionInsights } from "../domain/retention-insights";
import { projectReviewWorkload } from "../domain/workload-insights";
import type {
  CreateCardCommand,
  FreshStartCommand,
  InitializePreferencesCommand,
  LegacyImportCommand,
  RateCardCommand,
  StartSessionCommand,
  UndoRatingCommand,
  UpdatePreferencesCommand,
} from "../persistence/types";
import type { StudyRepository } from "./study-repository";
import { SqliteStudyRepository } from "./study-repository-sqlite";
import { StudyError } from "./study-errors";
import { systemStudyRuntime, toUtcTimestamp, type StudyRuntime } from "./runtime";

export class StudyService {
  constructor(
    private readonly repository: StudyRepository,
    private readonly runtime: StudyRuntime = systemStudyRuntime,
  ) {}

  loadState() {
    return this.repository.loadState();
  }

  loadPersonalInsightFacts() {
    return this.repository.loadPersonalInsightFacts();
  }

  loadPersonalInsights(timeZone: string) {
    let validatedTimeZone: string;
    try {
      validatedTimeZone = validateInsightTimeZone(timeZone);
    } catch {
      throw new StudyError("INVALID_TIME_ZONE", "Choose a valid local time zone.", {
        issues: [{ path: "timeZone", message: "The time zone is not supported." }],
      });
    }
    const generatedAt = toUtcTimestamp(this.runtime.now());
    const facts = this.repository.loadPersonalInsightFacts();
    return {
      generatedAt,
      timeZone: validatedTimeZone,
      activity: projectActivityInsights(facts.ratingEvents, generatedAt, validatedTimeZone),
      retention: projectRetentionInsights(facts.ratingEvents, generatedAt, validatedTimeZone),
      difficultCards: projectDifficultCardInsights(facts.ratingEvents, facts.cards),
      workload: projectReviewWorkload(facts.schedules, generatedAt, validatedTimeZone),
    };
  }

  createCard(command: CreateCardCommand) {
    return this.repository.createCard(command);
  }

  startSession(command: StartSessionCommand) {
    return this.repository.startSession(command);
  }

  initializePreferences(command: InitializePreferencesCommand) {
    return this.repository.initializePreferences(command);
  }

  updatePreferences(command: UpdatePreferencesCommand) {
    return this.repository.updatePreferences(command);
  }

  rateCard(command: RateCardCommand) {
    const result = this.repository.rateCard(command);
    return { ...result, serverNow: result.state.serverNow };
  }

  undoRating(command: UndoRatingCommand) {
    const result = this.repository.undoRating(command);
    return { ...result, serverNow: result.state.serverNow };
  }

  importLegacy(command: LegacyImportCommand) {
    return this.repository.importLegacy(command);
  }

  freshStart(command: FreshStartCommand) {
    return this.repository.freshStart(command);
  }
}

let sharedService: StudyService | undefined;

export function getStudyService(): StudyService {
  sharedService ??= new StudyService(new SqliteStudyRepository());
  return sharedService;
}

export function setStudyServiceForTests(service: StudyService | undefined): void {
  sharedService = service;
}