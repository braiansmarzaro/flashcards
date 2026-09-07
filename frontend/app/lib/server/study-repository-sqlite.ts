import { createHash } from "node:crypto";
import { FRENCH_DATASET } from "../dataset";
import {
  defaultSpacedRepetitionAlgorithm,
  type CardSchedule,
  type SpacedRepetitionAlgorithm,
} from "../domain/spaced-repetition";
import type { Card, Mastery, Rating, RatingCounts, SessionSummary } from "../domain/types";
import { validateStudyDocument } from "../persistence/study-schema";
import type {
  CardProgress,
  CreateCardCommand,
  FreshStartCommand,
  LegacyImportCommand,
  PersistedRatingEvent,
  RateCardCommand,
  StartSessionCommand,
  StudySessionState,
  StudyState,
  UndoRatingCommand,
} from "../persistence/types";
import { openStudyDatabase, type OpenStudyDatabaseOptions, type StudyDatabase } from "./database";
import { createVerifiedDatabaseBackup, FRESH_START_CONFIRMATION_TOKEN } from "./database-recovery";
import { StudyError } from "./study-errors";
import type { LegacyImportResult, RatingMutationResult, StudyRepository, UndoMutationResult } from "./study-repository";
import { systemStudyRuntime, toUtcTimestamp, type StudyRuntime } from "./runtime";

interface SqliteStudyRepositoryOptions extends OpenStudyDatabaseOptions {
  runtime?: StudyRuntime;
  algorithm?: SpacedRepetitionAlgorithm;
  failAt?: (checkpoint: string) => void;
}

interface CardRow {
  id: string;
  kind: "word-explanation" | "phrase-correction";
  origin: "bundled" | "learner";
  cefr_level: Card["cefrLevel"];
  term: string | null;
  incorrect_phrase: string | null;
  corrected_phrase: string | null;
  explanation: string;
  reviewed: 1 | null;
  created_at: string;
  updated_at: string;
  mastery: Mastery;
  last_rating: Rating | null;
  last_rated_at: string | null;
  review_count: number;
  due_at: string | null;
  algorithm_id: string | null;
  algorithm_state: string;
  progress_updated_at: string;
}

interface SessionRow {
  id: string;
  status: "active" | "completed";
  started_at: string;
  completed_at: string | null;
  current_side: "front" | "back";
  summary_starting_count: number;
  summary_hard: number;
  summary_good: number;
  summary_easy: number;
  summary_mastered: number;
}

interface StoredCommandRow {
  operation: string;
  payload_fingerprint: string;
  result_json: string;
}

function fingerprint(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function elapsedSince(lastRatedAt: string | null, now: Date): number | null {
  return lastRatedAt === null ? null : Math.max(0, now.getTime() - new Date(lastRatedAt).getTime());
}

function parseAlgorithmState(value: string | null): unknown {
  if (value === null) return {};
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return {};
  }
}

export class SqliteStudyRepository implements StudyRepository {
  readonly database: StudyDatabase;
  private readonly runtime: StudyRuntime;
  private readonly algorithm: SpacedRepetitionAlgorithm;
  private readonly failAt: (checkpoint: string) => void;

  constructor(options: SqliteStudyRepositoryOptions = {}) {
    this.runtime = options.runtime ?? systemStudyRuntime;
    this.algorithm = options.algorithm ?? defaultSpacedRepetitionAlgorithm;
    this.failAt = options.failAt ?? (() => undefined);
    this.database = openStudyDatabase(options);
    this.seedBundledCards();
    this.reconcileSchedules();
  }

  private reconcileSchedules(): void {
    const rows = this.database.connection.prepare(`
      SELECT card_id, algorithm_id FROM card_progress
      WHERE algorithm_id IS NULL OR algorithm_id <> ?
    `).all(this.algorithm.id) as Array<{ card_id: string; algorithm_id: string | null }>;
    if (rows.length === 0) return;
    const eventsForCard = this.database.connection.prepare(`
      SELECT rating, committed_at FROM rating_events
      WHERE card_id = ? AND reversed_at IS NULL ORDER BY committed_at, sequence
    `);
    const update = this.database.connection.prepare(`
      UPDATE card_progress SET due_at = ?, algorithm_id = ?, algorithm_state = ? WHERE card_id = ?
    `);
    this.database.connection.transaction(() => {
      for (const row of rows) {
        const events = eventsForCard.all(row.card_id) as Array<{ rating: Rating; committed_at: string }>;
        const initialTime = events.length > 0 ? new Date(events[0].committed_at) : this.runtime.now();
        let schedule = this.algorithm.createSchedule(row.card_id, initialTime);
        for (const event of events) {
          schedule = this.algorithm.review(schedule, event.rating, new Date(event.committed_at));
        }
        update.run(schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state), row.card_id);
      }
    })();
  }

  private seedBundledCards(): void {
    const initialized = this.database.connection.prepare(`
      SELECT 1 FROM app_metadata WHERE key IN ('dataset_version', 'legacy_import_completed') LIMIT 1
    `).get();
    const cardCount = (this.database.connection.prepare("SELECT COUNT(*) AS count FROM cards").get() as { count: number }).count;
    if (initialized || cardCount > 0) return;
    const insertCard = this.database.connection.prepare(`
      INSERT INTO cards (
        id, kind, origin, cefr_level, term, incorrect_phrase, corrected_phrase,
        explanation, reviewed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertProgress = this.database.connection.prepare(`
      INSERT INTO card_progress (card_id, mastery, last_rating, last_rated_at, review_count,
        due_at, algorithm_id, algorithm_state, updated_at)
      VALUES (?, ?, NULL, NULL, 0, ?, ?, ?, ?)
    `);
    const insertSource = this.database.connection.prepare("INSERT INTO card_sources (card_id, source_id) VALUES (?, ?)");
    const seed = this.database.connection.transaction(() => {
      for (const card of FRENCH_DATASET.cards) {
        insertCard.run(
          card.id,
          card.kind,
          card.origin,
          card.cefrLevel,
          card.kind === "word-explanation" ? card.term : null,
          card.kind === "phrase-correction" ? card.incorrectPhrase : null,
          card.kind === "phrase-correction" ? card.correctedPhrase : null,
          card.explanation,
          card.kind === "phrase-correction" ? 1 : null,
          card.createdAt,
          card.updatedAt,
        );
        const schedule = this.algorithm.createSchedule(card.id, this.runtime.now());
        insertProgress.run(card.id, card.mastery, schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state), card.updatedAt);
        for (const sourceId of card.sourceIds) insertSource.run(card.id, sourceId);
      }
      this.database.connection.prepare(`
        INSERT INTO app_metadata (key, value) VALUES ('dataset_version', ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `)
        .run(FRENCH_DATASET.datasetVersion);
    });
    seed();
  }

  private sourcesFor(cardId: string): string[] {
    return (this.database.connection.prepare("SELECT source_id FROM card_sources WHERE card_id = ? ORDER BY source_id").all(cardId) as Array<{ source_id: string }>)
      .map((row) => row.source_id);
  }

  private mapCard(row: CardRow): Card {
    const base = {
      id: row.id,
      origin: row.origin,
      cefrLevel: row.cefr_level,
      sourceIds: this.sourcesFor(row.id),
      mastery: row.mastery,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
    if (row.kind === "word-explanation") {
      if (row.term === null) throw new StudyError("INTEGRITY_CHECK_FAILED", "A stored card has invalid content.");
      return { ...base, kind: row.kind, term: row.term, explanation: row.explanation };
    }
    if (row.incorrect_phrase === null || row.corrected_phrase === null || row.reviewed !== 1) {
      throw new StudyError("INTEGRITY_CHECK_FAILED", "A stored card has invalid content.");
    }
    return {
      ...base,
      kind: row.kind,
      incorrectPhrase: row.incorrect_phrase,
      correctedPhrase: row.corrected_phrase,
      explanation: row.explanation,
      reviewed: true,
    };
  }

  private cardRows(): CardRow[] {
    return this.database.connection.prepare(`
      SELECT c.*, p.mastery, p.last_rating, p.last_rated_at, p.review_count,
        p.due_at, p.algorithm_id, p.algorithm_state, p.updated_at AS progress_updated_at
      FROM cards c JOIN card_progress p ON p.card_id = c.id
      ORDER BY c.rowid
    `).all() as CardRow[];
  }

  private progressFrom(row: CardRow, now: Date): CardProgress {
    return {
      cardId: row.id,
      mastery: row.mastery,
      lastRating: row.last_rating,
      lastRatedAt: row.last_rated_at,
      elapsedSinceLastRatingMs: elapsedSince(row.last_rated_at, now),
      reviewCount: row.review_count,
      dueAt: row.due_at,
      algorithmId: row.algorithm_id,
      algorithmState: parseAlgorithmState(row.algorithm_state),
      updatedAt: row.progress_updated_at,
    };
  }

  private scheduleFrom(row: CardRow): CardSchedule {
    return {
      cardId: row.id,
      dueAt: row.due_at,
      algorithmId: row.algorithm_id,
      state: parseAlgorithmState(row.algorithm_state),
    };
  }

  private countsFor(sessionId: string): RatingCounts {
    const rows = this.database.connection.prepare(`
      SELECT rating, COUNT(*) AS count FROM rating_events
      WHERE session_id = ? AND reversed_at IS NULL GROUP BY rating
    `).all(sessionId) as Array<{ rating: Rating; count: number }>;
    const counts: RatingCounts = { hard: 0, good: 0, easy: 0, mastered: 0 };
    for (const row of rows) counts[row.rating] = row.count;
    counts.mastered = (this.database.connection.prepare(`
      SELECT COUNT(DISTINCT card_id) AS count FROM rating_events
      WHERE session_id = ? AND rating = 'easy' AND reversed_at IS NULL
    `).get(sessionId) as { count: number }).count;
    return counts;
  }

  private sessionState(row: SessionRow, cardsById: Map<string, Card>, now: Date): StudySessionState {
    const startingCardIds = (this.database.connection.prepare(
      "SELECT card_id FROM session_cards WHERE session_id = ? ORDER BY starting_position",
    ).all(row.id) as Array<{ card_id: string }>).map((item) => item.card_id);
    const queue = (this.database.connection.prepare(
      "SELECT card_id FROM session_queue WHERE session_id = ? ORDER BY position",
    ).all(row.id) as Array<{ card_id: string }>).map((item) => item.card_id);
    const latestEvent = this.database.connection.prepare(`
      SELECT id, committed_at FROM rating_events
      WHERE session_id = ? AND reversed_at IS NULL ORDER BY sequence DESC LIMIT 1
    `).get(row.id) as { id: string; committed_at: string } | undefined;
    const expiresAt = latestEvent ? new Date(new Date(latestEvent.committed_at).getTime() + 5_000).toISOString() : null;
    const undo = latestEvent && expiresAt !== null && now.getTime() <= new Date(expiresAt).getTime()
      ? { ratingEventId: latestEvent.id, expiresAt }
      : null;
    return {
      id: row.id,
      status: row.status,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      currentSide: "front",
      startingCardIds,
      queue,
      counts: this.countsFor(row.id),
      currentCard: queue.length > 0 ? cardsById.get(queue[0]) ?? null : null,
      previews: queue.slice(1, 3).flatMap((id) => cardsById.get(id) ?? []),
      undo,
    };
  }

  loadState(): StudyState {
    const now = this.runtime.now();
    const rows = this.cardRows();
    const cards = rows.map((row) => this.mapCard(row));
    const dueCardIds = this.algorithm.selectCards(rows.map((row) => this.scheduleFrom(row)), now);
    const cardsById = new Map(cards.map((card) => [card.id, card]));
    const activeRow = this.database.connection.prepare(
      "SELECT * FROM study_sessions WHERE status = 'active' LIMIT 1",
    ).get() as SessionRow | undefined;
    const completedRow = this.database.connection.prepare(
      "SELECT * FROM study_sessions WHERE status = 'completed' ORDER BY completed_at DESC LIMIT 1",
    ).get() as SessionRow | undefined;
    const latestCompletedSummary: SessionSummary | null = completedRow ? {
      sessionId: completedRow.id,
      startedAt: completedRow.started_at,
      completedAt: completedRow.completed_at!,
      startingCardCount: completedRow.summary_starting_count || (this.database.connection.prepare(
        "SELECT COUNT(*) AS count FROM session_cards WHERE session_id = ?",
      ).get(completedRow.id) as { count: number }).count,
      counts: completedRow.summary_starting_count > 0 ? {
        hard: completedRow.summary_hard,
        good: completedRow.summary_good,
        easy: completedRow.summary_easy,
        mastered: completedRow.summary_mastered,
      } : this.countsFor(completedRow.id),
    } : null;
    const learnerCount = (this.database.connection.prepare("SELECT COUNT(*) AS count FROM cards WHERE origin = 'learner'").get() as { count: number }).count;
    const eventCount = (this.database.connection.prepare("SELECT COUNT(*) AS count FROM rating_events").get() as { count: number }).count;
    const importMarker = this.database.connection.prepare("SELECT value FROM app_metadata WHERE key = 'legacy_import_completed'").get();
    return {
      cards,
      progress: rows.map((row) => this.progressFrom(row, now)),
      dueCardCount: dueCardIds.length,
      activeSession: activeRow ? this.sessionState(activeRow, cardsById, now) : null,
      latestCompletedSummary,
      serverNow: toUtcTimestamp(now),
      legacyImportEligible: learnerCount === 0 && eventCount === 0 && importMarker === undefined,
    };
  }

  private storedCommand<T>(commandId: string, operation: string, payload: unknown): T | undefined {
    const row = this.database.connection.prepare(
      "SELECT operation, payload_fingerprint, result_json FROM mutation_commands WHERE command_id = ?",
    ).get(commandId) as StoredCommandRow | undefined;
    if (!row) return undefined;
    if (row.operation !== operation || row.payload_fingerprint !== fingerprint(payload)) {
      throw new StudyError("COMMAND_CONFLICT", "This command ID was already used for different input.");
    }
    return JSON.parse(row.result_json) as T;
  }

  private recordCommand(commandId: string, operation: string, payload: unknown, result: unknown, now: string): void {
    this.database.connection.prepare(`
      INSERT INTO mutation_commands (command_id, operation, payload_fingerprint, result_json, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(commandId, operation, fingerprint(payload), JSON.stringify(result), now);
  }

  createCard(command: CreateCardCommand): Card {
    const payload = { term: command.term.trim(), explanation: command.explanation.trim() };
    const replay = this.storedCommand<Card>(command.commandId, "create-card", payload);
    if (replay) return replay;
    if (payload.term.length === 0 || payload.explanation.length === 0 || payload.term.length > 20_000 || payload.explanation.length > 20_000) {
      throw new StudyError("INVALID_REQUEST", "Card content is invalid.");
    }
    const now = toUtcTimestamp(this.runtime.now());
    const card: Card = {
      id: this.runtime.createId(),
      kind: "word-explanation",
      origin: "learner",
      cefrLevel: null,
      sourceIds: [],
      term: payload.term,
      explanation: payload.explanation,
      mastery: "learning",
      createdAt: now,
      updatedAt: now,
    };
    const schedule = this.algorithm.createSchedule(card.id, this.runtime.now());
    this.database.connection.transaction(() => {
      this.database.connection.prepare(`
        INSERT INTO cards (id, kind, origin, cefr_level, term, incorrect_phrase, corrected_phrase,
          explanation, reviewed, created_at, updated_at)
        VALUES (?, 'word-explanation', 'learner', NULL, ?, NULL, NULL, ?, NULL, ?, ?)
      `).run(card.id, card.term, card.explanation, now, now);
      this.database.connection.prepare(`
        INSERT INTO card_progress (card_id, mastery, last_rating, last_rated_at, review_count,
          due_at, algorithm_id, algorithm_state, updated_at)
        VALUES (?, 'learning', NULL, NULL, 0, ?, ?, ?, ?)
      `).run(card.id, schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state), now);
      this.recordCommand(command.commandId, "create-card", payload, card, now);
    })();
    return card;
  }

  startSession(command: StartSessionCommand): StudyState {
    const payload = {};
    const replay = this.storedCommand<StudyState>(command.commandId, "start-session", payload);
    if (replay) return replay;
    if (this.database.connection.prepare("SELECT id FROM study_sessions WHERE status = 'active'").get()) {
      throw new StudyError("ACTIVE_SESSION_EXISTS", "A study session is already active.", { state: this.loadState() });
    }
    const nowDate = this.runtime.now();
    const cardIds = this.algorithm.selectCards(this.cardRows().map((row) => this.scheduleFrom(row)), nowDate);
    if (cardIds.length === 0) throw new StudyError("EMPTY_COLLECTION", "There are no cards due for study.");
    const now = toUtcTimestamp(nowDate);
    const sessionId = this.runtime.createId();
    let state: StudyState;
    this.database.connection.transaction(() => {
      this.database.connection.prepare(`
        INSERT INTO study_sessions (id, status, started_at, completed_at, current_side)
        VALUES (?, 'active', ?, NULL, 'front')
      `).run(sessionId, now);
      const insertSnapshot = this.database.connection.prepare(
        "INSERT INTO session_cards (session_id, card_id, starting_position) VALUES (?, ?, ?)",
      );
      const insertQueue = this.database.connection.prepare(
        "INSERT INTO session_queue (session_id, card_id, position) VALUES (?, ?, ?)",
      );
      cardIds.forEach((cardId, position) => {
        insertSnapshot.run(sessionId, cardId, position);
        insertQueue.run(sessionId, cardId, position);
      });
      state = this.loadState();
      this.recordCommand(command.commandId, "start-session", payload, state, now);
    })();
    return state!;
  }

  rateCard(command: RateCardCommand): RatingMutationResult {
    const payload = { sessionId: command.sessionId, cardId: command.cardId, rating: command.rating };
    const replay = this.storedCommand<RatingMutationResult>(command.commandId, "rate-card", payload);
    if (replay) return replay;
    const now = toUtcTimestamp(this.runtime.now());
    const eventId = this.runtime.createId();
    let result: RatingMutationResult;
    this.database.connection.transaction(() => {
      const session = this.database.connection.prepare(
        "SELECT * FROM study_sessions WHERE id = ? AND status = 'active'",
      ).get(command.sessionId) as SessionRow | undefined;
      const queueHead = this.database.connection.prepare(
        "SELECT card_id, position FROM session_queue WHERE session_id = ? ORDER BY position LIMIT 1",
      ).get(command.sessionId) as { card_id: string; position: number } | undefined;
      if (!session || !queueHead || queueHead.card_id !== command.cardId) {
        throw new StudyError("STALE_SESSION_STATE", "The study session changed. Reloaded the current card.", { state: this.loadState() });
      }
      const progress = this.database.connection.prepare("SELECT * FROM card_progress WHERE card_id = ?").get(command.cardId) as {
        mastery: Mastery;
        last_rating: Rating | null;
        last_rated_at: string | null;
        review_count: number;
        due_at: string | null;
        algorithm_id: string | null;
        algorithm_state: string;
      };
      const review = this.algorithm.review({
        cardId: command.cardId,
        dueAt: progress.due_at,
        algorithmId: progress.algorithm_id,
        state: parseAlgorithmState(progress.algorithm_state),
      }, command.rating, this.runtime.now());
      const sequence = (this.database.connection.prepare(
        "SELECT COALESCE(MAX(sequence), 0) + 1 AS sequence FROM rating_events WHERE session_id = ?",
      ).get(command.sessionId) as { sequence: number }).sequence;
      this.database.connection.prepare(`
        INSERT INTO rating_events (
          id, command_id, session_id, card_id, rating, sequence, committed_at, reversed_at,
          previous_mastery, previous_last_rating, previous_last_rated_at, previous_review_count,
          previous_queue_position, previous_due_at, previous_algorithm_id, previous_algorithm_state
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        eventId,
        command.commandId,
        command.sessionId,
        command.cardId,
        command.rating,
        sequence,
        now,
        progress.mastery,
        progress.last_rating,
        progress.last_rated_at,
        progress.review_count,
        queueHead.position,
        progress.due_at,
        progress.algorithm_id,
        progress.algorithm_state,
      );
      this.failAt("rating:after-event");
      this.database.connection.prepare("DELETE FROM session_queue WHERE session_id = ? AND card_id = ?")
        .run(command.sessionId, command.cardId);
      if (review.repeatInSession) {
        const nextPosition = (this.database.connection.prepare(
          "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM session_queue WHERE session_id = ?",
        ).get(command.sessionId) as { position: number }).position;
        this.database.connection.prepare("INSERT INTO session_queue (session_id, card_id, position) VALUES (?, ?, ?)")
          .run(command.sessionId, command.cardId, nextPosition);
      }
          this.failAt("rating:after-queue");
      this.database.connection.prepare(`
        UPDATE card_progress SET mastery = ?, last_rating = ?, last_rated_at = ?,
          review_count = review_count + 1, due_at = ?, algorithm_id = ?, algorithm_state = ?,
          updated_at = ? WHERE card_id = ?
      `).run(review.mastery, command.rating, now, review.dueAt, review.algorithmId, JSON.stringify(review.state), now, command.cardId);
      this.failAt("rating:after-progress");
      const remaining = (this.database.connection.prepare(
        "SELECT COUNT(*) AS count FROM session_queue WHERE session_id = ?",
      ).get(command.sessionId) as { count: number }).count;
      if (remaining === 0) {
        this.database.connection.prepare(
          "UPDATE study_sessions SET status = 'completed', completed_at = ? WHERE id = ?",
        ).run(now, command.sessionId);
      }
      this.failAt("rating:after-completion");
      const state = this.loadState();
      const sessionRow = this.database.connection.prepare("SELECT * FROM study_sessions WHERE id = ?")
        .get(command.sessionId) as SessionRow;
      const cardsById = new Map(state.cards.map((card) => [card.id, card]));
      result = {
        state,
        session: this.sessionState(sessionRow, cardsById, this.runtime.now()),
        ratingEventId: eventId,
        undoExpiresAt: new Date(new Date(now).getTime() + 5_000).toISOString(),
      };
      this.recordCommand(command.commandId, "rate-card", payload, result, now);
    })();
    return result!;
  }

  undoRating(command: UndoRatingCommand): UndoMutationResult {
    const payload = { sessionId: command.sessionId, ratingEventId: command.ratingEventId };
    const replay = this.storedCommand<UndoMutationResult>(command.commandId, "undo-rating", payload);
    if (replay) return replay;
    const nowDate = this.runtime.now();
    const now = toUtcTimestamp(nowDate);
    let result: UndoMutationResult;
    this.database.connection.transaction(() => {
      const event = this.database.connection.prepare(`
        SELECT * FROM rating_events WHERE id = ? AND session_id = ?
      `).get(command.ratingEventId, command.sessionId) as {
        id: string;
        card_id: string;
        committed_at: string;
        reversed_at: string | null;
        sequence: number;
        previous_mastery: Mastery;
        previous_last_rating: Rating | null;
        previous_last_rated_at: string | null;
        previous_review_count: number;
        previous_queue_position: number;
        previous_due_at: string | null;
        previous_algorithm_id: string | null;
        previous_algorithm_state: string | null;
      } | undefined;
      const latest = this.database.connection.prepare(`
        SELECT id FROM rating_events WHERE session_id = ? AND reversed_at IS NULL
        ORDER BY sequence DESC LIMIT 1
      `).get(command.sessionId) as { id: string } | undefined;
      const expiresAt = event ? new Date(new Date(event.committed_at).getTime() + 5_000).getTime() : 0;
      if (!event || event.reversed_at !== null || latest?.id !== event.id || nowDate.getTime() > expiresAt) {
        throw new StudyError("UNDO_UNAVAILABLE", "The latest rating can no longer be undone.");
      }

      this.database.connection.prepare("UPDATE rating_events SET reversed_at = ? WHERE id = ?").run(now, event.id);
      this.database.connection.prepare(`
        UPDATE card_progress SET mastery = ?, last_rating = ?, last_rated_at = ?,
          review_count = ?, due_at = ?, algorithm_id = ?, algorithm_state = ?,
          updated_at = ? WHERE card_id = ?
      `).run(
        event.previous_mastery,
        event.previous_last_rating,
        event.previous_last_rated_at,
        event.previous_review_count,
        event.previous_due_at,
        event.previous_algorithm_id,
        event.previous_algorithm_state ?? "{}",
        now,
        event.card_id,
      );
      this.database.connection.prepare("DELETE FROM session_queue WHERE session_id = ? AND card_id = ?")
        .run(command.sessionId, event.card_id);
      this.database.connection.prepare("INSERT INTO session_queue (session_id, card_id, position) VALUES (?, ?, ?)")
        .run(command.sessionId, event.card_id, event.previous_queue_position);
      this.database.connection.prepare(`
        UPDATE study_sessions SET status = 'active', completed_at = NULL, current_side = 'front' WHERE id = ?
      `).run(command.sessionId);
      const state = this.loadState();
      if (!state.activeSession) throw new StudyError("INTEGRITY_CHECK_FAILED", "The restored study session is unavailable.");
      result = { state, session: state.activeSession, ratingEventId: event.id };
      this.recordCommand(command.commandId, "undo-rating", payload, result, now);
    })();
    return result!;
  }

  loadRatingHistory(cardId: string): PersistedRatingEvent[] {
    return (this.database.connection.prepare(`
      SELECT id, command_id, session_id, card_id, rating, sequence, committed_at, reversed_at,
        previous_mastery, previous_last_rating, previous_last_rated_at, previous_review_count,
        previous_queue_position, previous_due_at, previous_algorithm_id, previous_algorithm_state
      FROM rating_events WHERE card_id = ? ORDER BY committed_at, sequence
    `).all(cardId) as Array<{
      id: string;
      command_id: string;
      session_id: string;
      card_id: string;
      rating: Rating;
      sequence: number;
      committed_at: string;
      reversed_at: string | null;
      previous_mastery: Mastery;
      previous_last_rating: Rating | null;
      previous_last_rated_at: string | null;
      previous_review_count: number;
      previous_queue_position: number;
      previous_due_at: string | null;
      previous_algorithm_id: string | null;
      previous_algorithm_state: string | null;
    }>).map((row) => ({
      id: row.id,
      commandId: row.command_id,
      sessionId: row.session_id,
      cardId: row.card_id,
      rating: row.rating,
      sequence: row.sequence,
      committedAt: row.committed_at,
      reversedAt: row.reversed_at,
      previousMastery: row.previous_mastery,
      previousLastRating: row.previous_last_rating,
      previousLastRatedAt: row.previous_last_rated_at,
      previousReviewCount: row.previous_review_count,
      previousQueuePosition: row.previous_queue_position,
      previousDueAt: row.previous_due_at,
      previousAlgorithmId: row.previous_algorithm_id,
      previousAlgorithmState: parseAlgorithmState(row.previous_algorithm_state),
    }));
  }

  importLegacy(command: LegacyImportCommand): LegacyImportResult {
    const parsed = validateStudyDocument(command.document);
    if (!parsed.success) throw new StudyError("INVALID_REQUEST", "The legacy study document is invalid.");
    const payload = parsed.data;
    const replay = this.storedCommand<LegacyImportResult>(command.commandId, "legacy-import", payload);
    if (replay) return replay;
    if (!this.loadState().legacyImportEligible) {
      throw new StudyError("IMPORT_NOT_ELIGIBLE", "Legacy import is not eligible for this database.");
    }
    const now = toUtcTimestamp(this.runtime.now());
    let result: LegacyImportResult;
    this.database.connection.transaction(() => {
      this.database.connection.exec(`
        DELETE FROM mutation_commands;
        DELETE FROM study_sessions;
        DELETE FROM cards;
        DELETE FROM app_metadata;
      `);
      this.failAt("import:after-delete");
      const insertCard = this.database.connection.prepare(`
        INSERT INTO cards (id, kind, origin, cefr_level, term, incorrect_phrase, corrected_phrase,
          explanation, reviewed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertProgress = this.database.connection.prepare(`
        INSERT INTO card_progress (card_id, mastery, last_rating, last_rated_at, review_count,
          due_at, algorithm_id, algorithm_state, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertSource = this.database.connection.prepare("INSERT INTO card_sources (card_id, source_id) VALUES (?, ?)");
      const activeEvents = payload.activeSession?.ratingEvents ?? [];
      for (const card of payload.cards) {
        insertCard.run(
          card.id,
          card.kind,
          card.origin,
          card.cefrLevel,
          card.kind === "word-explanation" ? card.term : null,
          card.kind === "phrase-correction" ? card.incorrectPhrase : null,
          card.kind === "phrase-correction" ? card.correctedPhrase : null,
          card.explanation,
          card.kind === "phrase-correction" ? 1 : null,
          card.createdAt,
          card.updatedAt,
        );
        const effectiveEvents = activeEvents.filter((event) => event.cardId === card.id && event.reversedAt === null);
        const latest = effectiveEvents.at(-1);
        const schedule = this.algorithm.createSchedule(card.id, this.runtime.now());
        insertProgress.run(card.id, card.mastery, latest?.rating ?? null, latest?.committedAt ?? null,
          effectiveEvents.length, schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state), card.updatedAt);
        for (const sourceId of card.sourceIds) insertSource.run(card.id, sourceId);
      }

      const insertSession = this.database.connection.prepare(`
        INSERT INTO study_sessions (id, status, started_at, completed_at, current_side,
          summary_starting_count, summary_hard, summary_good, summary_easy, summary_mastered)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const summary of payload.sessionHistory) {
        insertSession.run(
          summary.sessionId,
          "completed",
          summary.startedAt,
          summary.completedAt,
          "front",
          summary.startingCardCount,
          summary.counts.hard,
          summary.counts.good,
          summary.counts.easy,
          summary.counts.mastered,
        );
      }
      if (payload.activeSession) {
        const session = payload.activeSession;
        insertSession.run(session.id, "active", session.startedAt, null, "front", 0, 0, 0, 0, 0);
        const snapshot = this.database.connection.prepare("INSERT INTO session_cards (session_id, card_id, starting_position) VALUES (?, ?, ?)");
        const queue = this.database.connection.prepare("INSERT INTO session_queue (session_id, card_id, position) VALUES (?, ?, ?)");
        session.startingCardIds.forEach((cardId, index) => snapshot.run(session.id, cardId, index));
        session.queue.forEach((cardId, index) => queue.run(session.id, cardId, index));
        const insertEvent = this.database.connection.prepare(`
          INSERT INTO rating_events (id, command_id, session_id, card_id, rating, sequence,
            committed_at, reversed_at, previous_mastery, previous_last_rating,
            previous_last_rated_at, previous_review_count, previous_queue_position)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, 0)
        `);
        session.ratingEvents.forEach((event, index) => {
          insertEvent.run(event.id, `legacy:${event.id}`, session.id, event.cardId, event.rating, event.sequence, event.committedAt, event.reversedAt, "learning", index);
        });
      }
      if (payload.seededDatasetVersion) {
        this.database.connection.prepare("INSERT INTO app_metadata (key, value) VALUES ('dataset_version', ?)").run(payload.seededDatasetVersion);
      }
      this.database.connection.prepare("INSERT INTO app_metadata (key, value) VALUES ('legacy_import_completed', ?)").run(now);
      result = {
        cardIds: payload.cards.map((card) => card.id),
        eventCount: activeEvents.length,
        sessionCount: payload.sessionHistory.length + (payload.activeSession ? 1 : 0),
        completed: true,
      };
      this.recordCommand(command.commandId, "legacy-import", payload, result, now);
    })();
    return result!;
  }

  freshStart(command: FreshStartCommand): StudyState {
    const payload = { confirmationToken: command.confirmationToken };
    const replay = this.storedCommand<StudyState>(command.commandId, "fresh-start", payload);
    if (replay) return replay;
    if (command.confirmationToken !== FRESH_START_CONFIRMATION_TOKEN) {
      throw new StudyError("INVALID_REQUEST", "Fresh start confirmation is invalid.");
    }
    createVerifiedDatabaseBackup(this.database);
    const now = toUtcTimestamp(this.runtime.now());
    let state: StudyState;
    this.database.connection.transaction(() => {
      this.database.connection.exec(`
        DELETE FROM mutation_commands;
        DELETE FROM study_sessions;
        DELETE FROM cards;
        DELETE FROM app_metadata;
      `);
      this.seedBundledCards();
      state = this.loadState();
      this.recordCommand(command.commandId, "fresh-start", payload, state, now);
    })();
    return state!;
  }

  close(): void {
    if (this.database.connection.open) this.database.close();
  }
}