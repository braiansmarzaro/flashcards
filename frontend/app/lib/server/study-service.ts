import type {
  CreateCardCommand,
  FreshStartCommand,
  LegacyImportCommand,
  RateCardCommand,
  StartSessionCommand,
  UndoRatingCommand,
} from "../persistence/types";
import type { StudyRepository } from "./study-repository";
import { SqliteStudyRepository } from "./study-repository-sqlite";

export class StudyService {
  constructor(private readonly repository: StudyRepository) {}

  loadState() {
    return this.repository.loadState();
  }

  createCard(command: CreateCardCommand) {
    return this.repository.createCard(command);
  }

  startSession(command: StartSessionCommand) {
    return this.repository.startSession(command);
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