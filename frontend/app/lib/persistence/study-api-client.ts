import type { Card } from "../domain/types";
import type { CreateCardCommand, InitializePreferencesCommand, RateCardCommand, StartSessionCommand, StudySessionState, StudyState, UndoRatingCommand, UpdatePreferencesCommand } from "./types";
import { studyStateResponseSchema } from "./study-api-schema";

interface ApiErrorEnvelope {
  error?: { code?: string; message?: string };
  state?: StudyState;
}

export class StudyApiClientError extends Error {
  constructor(readonly code: string, message: string, readonly state?: StudyState) {
    super(message);
    this.name = "StudyApiClientError";
  }
}

async function requestJson(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = await response.json().catch(() => null) as ApiErrorEnvelope | null;
  if (!response.ok) {
    throw new StudyApiClientError(body?.error?.code ?? "DATABASE_UNAVAILABLE", body?.error?.message ?? "Durable study storage is unavailable.", body?.state);
  }
  return body;
}

export async function loadStudyState(): Promise<StudyState> {
  return studyStateResponseSchema.parse(await requestJson("/api/study/state")) as StudyState;
}

export async function createStudyCard(command: CreateCardCommand): Promise<Card> {
  return await requestJson("/api/study/cards", { method: "POST", body: JSON.stringify(command) }) as Card;
}

export async function startRemoteSession(command: StartSessionCommand): Promise<StudyState> {
  return studyStateResponseSchema.parse(await requestJson("/api/study/sessions", { method: "POST", body: JSON.stringify(command) })) as StudyState;
}

export interface RemoteRatingResult {
  state: StudyState;
  session: StudySessionState;
  ratingEventId: string;
  undoExpiresAt: string;
  serverNow: string;
}

export async function rateRemoteCard(command: RateCardCommand): Promise<RemoteRatingResult> {
  const body = await requestJson(`/api/study/sessions/${command.sessionId}/ratings`, {
    method: "POST",
    body: JSON.stringify({ commandId: command.commandId, cardId: command.cardId, rating: command.rating }),
  }) as RemoteRatingResult;
  return { ...body, state: studyStateResponseSchema.parse(body.state) as StudyState };
}

export interface RemoteUndoResult {
  state: StudyState;
  session: StudySessionState;
  ratingEventId: string;
}

export async function undoRemoteRating(command: UndoRatingCommand): Promise<RemoteUndoResult> {
  const body = await requestJson(`/api/study/sessions/${command.sessionId}/undo`, {
    method: "POST",
    body: JSON.stringify({ commandId: command.commandId, ratingEventId: command.ratingEventId }),
  }) as RemoteUndoResult;
  return { ...body, state: studyStateResponseSchema.parse(body.state) as StudyState };
}

export async function freshStartStudy(): Promise<StudyState> {
  return studyStateResponseSchema.parse(await requestJson("/api/study/fresh-start", {
    method: "POST",
    body: JSON.stringify({ commandId: crypto.randomUUID(), confirmationToken: "RESET_LOCAL_STUDY_DATA" }),
  })) as StudyState;
}

export async function initializeStudyPreferences(command: InitializePreferencesCommand): Promise<StudyState> {
  return studyStateResponseSchema.parse(await requestJson("/api/study/preferences/initialize", {
    method: "POST",
    body: JSON.stringify(command),
  })) as StudyState;
}

export async function updateStudyPreferences(command: UpdatePreferencesCommand): Promise<StudyState> {
  return studyStateResponseSchema.parse(await requestJson("/api/study/preferences", {
    method: "PUT",
    body: JSON.stringify(command),
  })) as StudyState;
}