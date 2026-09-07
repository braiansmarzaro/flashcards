import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const SQLITE_TEST_DIRECTORY_PREFIX = "fluxflash-sqlite-";

export interface TemporarySqliteDatabase {
	directory: string;
	path: string;
	open: () => Database.Database;
	cleanup: () => void;
}

export interface StoredScheduleFixture {
	dueAt: string;
	algorithmId: string;
	state: unknown;
}

export function createTemporarySqliteDatabase(): TemporarySqliteDatabase {
	const directory = mkdtempSync(join(tmpdir(), SQLITE_TEST_DIRECTORY_PREFIX));
	const path = join(directory, "study.sqlite");
	return {
		directory,
		path,
		open: () => new Database(path),
		cleanup: () => rmSync(directory, { recursive: true, force: true }),
	};
}

export function setStoredSchedule(
	database: Database.Database,
	cardId: string,
	schedule: StoredScheduleFixture,
): void {
	database.prepare(`
		UPDATE card_progress
		SET due_at = ?, algorithm_id = ?, algorithm_state = ?
		WHERE card_id = ?
	`).run(schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state), cardId);
}

export function setStudyPreferences(
	database: Database.Database,
	preferences: { dailyNewCardLimit: number; timeZone: string; updatedAt: string },
): void {
	database.prepare(`
		INSERT INTO study_preferences (id, daily_new_card_limit, time_zone, updated_at)
		VALUES (1, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			daily_new_card_limit = excluded.daily_new_card_limit,
			time_zone = excluded.time_zone,
			updated_at = excluded.updated_at
	`).run(preferences.dailyNewCardLimit, preferences.timeZone, preferences.updatedAt);
}

export function recordDailyIntroduction(
	database: Database.Database,
	introduction: { cardId: string; localDate: string; introducedAt: string; sessionId: string },
): void {
	database.prepare(`
		INSERT INTO daily_card_introductions (card_id, local_date, introduced_at, session_id)
		VALUES (?, ?, ?, ?)
	`).run(introduction.cardId, introduction.localDate, introduction.introducedAt, introduction.sessionId);
}

export function corruptStoredSchedule(database: Database.Database, cardId: string): void {
	database.prepare(`
		UPDATE card_progress SET algorithm_state = '{"state":"unsupported"}' WHERE card_id = ?
	`).run(cardId);
}

export function setAllStoredSchedules(
	database: Database.Database,
	schedule: StoredScheduleFixture,
): void {
	database.prepare(`
		UPDATE card_progress SET due_at = ?, algorithm_id = ?, algorithm_state = ?
	`).run(schedule.dueAt, schedule.algorithmId, JSON.stringify(schedule.state));
}