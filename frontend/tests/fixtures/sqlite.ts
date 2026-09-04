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