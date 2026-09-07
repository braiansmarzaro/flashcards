import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { StudyApiError } from "./route-types";
import { isStudyError, type StudyErrorCode } from "../../lib/server/study-errors";

const statusByCode: Record<StudyErrorCode, number> = {
  ACTIVE_SESSION_EXISTS: 409,
  COMMAND_CONFLICT: 409,
  DATABASE_UNAVAILABLE: 500,
  EMPTY_COLLECTION: 409,
  IMPORT_NOT_ELIGIBLE: 409,
  INTEGRITY_CHECK_FAILED: 500,
  INVALID_REQUEST: 400,
  INVALID_TIME_ZONE: 400,
  MIGRATION_FAILED: 500,
  NO_CARDS_DUE: 409,
  NOT_FOUND: 404,
  SCHEDULE_UNAVAILABLE: 500,
  STALE_SESSION_STATE: 409,
  UNDO_UNAVAILABLE: 409,
};

const noStoreHeaders = { "Cache-Control": "no-store" };

export function studyJson<T>(body: T, status = 200): NextResponse<T> {
  return NextResponse.json(body, { status, headers: noStoreHeaders });
}

export function studyErrorResponse(error: unknown): NextResponse<StudyApiError> {
  if (error instanceof ZodError) {
    return studyJson({
      error: {
        code: "INVALID_REQUEST",
        message: "The request is invalid.",
        issues: error.issues.map((issue) => ({ path: issue.path.map(String).join("."), message: issue.message })),
      },
    }, 400);
  }
  if (isStudyError(error)) {
    return studyJson({
      error: {
        code: error.code,
        message: error.message,
        issues: error.options.issues ?? [],
      },
      ...(error.options.state ? { state: error.options.state } : {}),
    }, statusByCode[error.code]);
  }
  return studyJson({
    error: {
      code: "DATABASE_UNAVAILABLE",
      message: "Durable study storage is unavailable.",
      issues: [],
    },
  }, 500);
}