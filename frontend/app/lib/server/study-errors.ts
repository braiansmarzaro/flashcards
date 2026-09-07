import type { StudyState, ValidationIssue } from "../persistence/types";

export type StudyErrorCode =
  | "ACTIVE_SESSION_EXISTS"
  | "COMMAND_CONFLICT"
  | "DATABASE_UNAVAILABLE"
  | "EMPTY_COLLECTION"
  | "IMPORT_NOT_ELIGIBLE"
  | "INTEGRITY_CHECK_FAILED"
  | "INVALID_REQUEST"
  | "INVALID_TIME_ZONE"
  | "MIGRATION_FAILED"
  | "NO_CARDS_DUE"
  | "NOT_FOUND"
  | "SCHEDULE_UNAVAILABLE"
  | "STALE_SESSION_STATE"
  | "UNDO_UNAVAILABLE";

export class StudyError extends Error {
  constructor(
    readonly code: StudyErrorCode,
    message: string,
    readonly options: {
      issues?: ValidationIssue[];
      state?: StudyState;
      cause?: unknown;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "StudyError";
  }
}

export function isStudyError(error: unknown): error is StudyError {
  return error instanceof StudyError;
}