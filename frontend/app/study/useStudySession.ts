"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PersistedStudyDocument, Rating, SessionSummary, StudySession } from "../lib/domain/types";
import { toggleCardSide } from "../lib/domain/study-session";
import { loadStudyState, rateRemoteCard, startRemoteSession, undoRemoteRating } from "../lib/persistence/study-api-client";
import type { StudySessionState, StudyState } from "../lib/persistence/types";

type StudyView =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "caught-up"; state: StudyState }
  | { status: "recovery" }
  | { status: "active"; document: PersistedStudyDocument; session: StudySession; temporary: false }
  | { status: "complete"; summary: SessionSummary; document: PersistedStudyDocument; session: StudySession; state: StudyState; temporary: false };

function documentFrom(state: StudyState): PersistedStudyDocument {
  return {
    schemaVersion: 2,
    seededDatasetVersion: null,
    cards: state.cards,
    activeSession: null,
    sessionHistory: state.latestCompletedSummary ? [state.latestCompletedSummary] : [],
  };
}

function sessionFrom(session: StudySessionState, ratingEventId?: string, undoExpiresAt?: string): StudySession {
  const undo = session.undo ?? (ratingEventId && undoExpiresAt ? { ratingEventId, expiresAt: undoExpiresAt } : null);
  return {
    id: session.id,
    status: session.status,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    startingCardIds: session.startingCardIds,
    queue: session.queue,
    currentSide: session.currentSide,
    counts: session.counts,
    ratingEvents: [],
    undo: undo ? {
      ...undo,
      queueBefore: session.queue,
      countsBefore: session.counts,
      cardMasteryBefore: "learning",
    } : null,
    activeTransitionId: null,
  };
}

async function initializeStudy(): Promise<StudyView> {
  let state = await loadStudyState();
  if (state.cards.length === 0) return { status: "empty" };
  if (!state.activeSession && state.sessionCardCount === 0) return { status: "caught-up", state };
  if (!state.activeSession) {
    try {
      state = await startRemoteSession({ commandId: crypto.randomUUID() });
    } catch (error) {
      const caughtUp = error && typeof error === "object" && "code" in error && "state" in error
        ? error as { code: string; state?: StudyState }
        : undefined;
      if (caughtUp?.code === "NO_CARDS_DUE" && caughtUp.state) return { status: "caught-up", state: caughtUp.state };
      throw error;
    }
  }
  if (!state.activeSession) return { status: "recovery" };
  return {
    status: "active",
    document: documentFrom(state),
    session: sessionFrom(state.activeSession),
    temporary: false,
  };
}

export function useStudySession() {
  const [view, setView] = useState<StudyView>({ status: "loading" });
  const committing = useRef(false);

  useEffect(() => {
    let active = true;
    initializeStudy()
      .then((next) => { if (active) setView(next); })
      .catch(() => { if (active) setView({ status: "recovery" }); });
    return () => { active = false; };
  }, []);

  const flip = useCallback(() => {
    setView((current) => current.status === "active"
      ? { ...current, session: toggleCardSide(current.session) }
      : current);
  }, []);

  const rate = useCallback(async (rating: Rating) => {
    if (committing.current || view.status !== "active" || view.session.queue.length === 0) return;
    committing.current = true;
    try {
      const result = await rateRemoteCard({
        commandId: crypto.randomUUID(),
        sessionId: view.session.id,
        cardId: view.session.queue[0],
        rating,
      });
      const session = sessionFrom(result.session, result.ratingEventId, result.undoExpiresAt);
      const document = documentFrom(result.state);
      if (session.status === "completed") {
        const summary = result.state.latestCompletedSummary ?? {
          sessionId: session.id,
          startedAt: session.startedAt,
          completedAt: session.completedAt!,
          startingCardCount: session.startingCardIds.length,
          counts: session.counts,
        };
        setView({ status: "complete", summary, document, session, state: result.state, temporary: false });
      } else {
        setView({ status: "active", document, session, temporary: false });
      }
    } catch (error) {
      const state = error && typeof error === "object" && "state" in error
        ? (error as { state?: StudyState }).state
        : undefined;
      if (state?.activeSession) {
        setView({ status: "active", document: documentFrom(state), session: sessionFrom(state.activeSession), temporary: false });
      }
    } finally {
      committing.current = false;
    }
  }, [view]);

  const undo = useCallback(async () => {
    if ((view.status !== "active" && view.status !== "complete") || !view.session.undo) return;
    try {
      const result = await undoRemoteRating({
        commandId: crypto.randomUUID(),
        sessionId: view.session.id,
        ratingEventId: view.session.undo.ratingEventId,
      });
      setView({
        status: "active",
        document: documentFrom(result.state),
        session: sessionFrom(result.session),
        temporary: false,
      });
    } catch {
      // Preserve the last authoritative view when durable undo fails.
    }
  }, [view]);

  useEffect(() => {
    if (view.status !== "active" && view.status !== "complete") return;
    const expiresAt = view.session.undo?.expiresAt;
    if (!expiresAt) return;
    const timeout = window.setTimeout(() => {
      setView((current) => current.status === "active" || current.status === "complete"
        ? { ...current, session: { ...current.session, undo: null } }
        : current);
    }, Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [view]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.code === "Space") { event.preventDefault(); flip(); }
      if (event.key === "1") void rate("hard");
      if (event.key === "2") void rate("good");
      if (event.key === "3") void rate("easy");
      if (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)) void undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flip, rate, undo]);

  return { view, flip, rate, undo, committing };
}