import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { StudyError } from "./study-errors";

const MINIMUM_WAL_VERSION = [3, 51, 3] as const;
const migrations = [
  { version: 1, filename: "001-initial.sql" },
  { version: 2, filename: "002-session-summaries.sql" },
  { version: 3, filename: "003-spaced-repetition.sql" },
  { version: 4, filename: "004-local-spaced-repetition.sql" },
] as const;

export interface StudyDatabase {
  connection: Database.Database;
  path: string;
  journalMode: string;
  close: () => void;
}

export interface OpenStudyDatabaseOptions {
  path?: string;
  busyTimeoutMs?: number;
}

function defaultDatabasePath(): string {
  return resolve(process.env.FLUXFLASH_DB_PATH ?? join(process.cwd(), "data", "study.sqlite"));
}

function migrationSql(filename: string): string {
  return readFileSync(join(process.cwd(), "app", "lib", "server", "migrations", filename), "utf8");
}

function checksum(sql: string): string {
  return createHash("sha256").update(sql).digest("hex");
}

function supportsSafeWal(version: string): boolean {
  const parts = version.split(".").map(Number);
  for (let index = 0; index < MINIMUM_WAL_VERSION.length; index += 1) {
    if ((parts[index] ?? 0) > MINIMUM_WAL_VERSION[index]) return true;
    if ((parts[index] ?? 0) < MINIMUM_WAL_VERSION[index]) return false;
  }
  return true;
}

function runMigrations(connection: Database.Database): void {
  connection.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY CHECK (version > 0),
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL
    ) STRICT
  `);

  for (const migration of migrations) {
    const sql = migrationSql(migration.filename);
    const migrationChecksum = checksum(sql);
    const applied = connection.prepare("SELECT checksum FROM schema_migrations WHERE version = ?").get(migration.version) as { checksum: string } | undefined;
    if (applied) {
      if (applied.checksum !== migrationChecksum) {
        throw new StudyError("MIGRATION_FAILED", "An applied database migration has changed.");
      }
      continue;
    }

    connection.exec("BEGIN IMMEDIATE");
    try {
      connection.exec(sql);
      connection.prepare("INSERT INTO schema_migrations (version, checksum, applied_at) VALUES (?, ?, ?)")
        .run(migration.version, migrationChecksum, new Date().toISOString());
      connection.exec("COMMIT");
    } catch (error) {
      connection.exec("ROLLBACK");
      throw new StudyError("MIGRATION_FAILED", "The study database could not be migrated.", { cause: error });
    }
  }
}

export function openStudyDatabase(options: OpenStudyDatabaseOptions = {}): StudyDatabase {
  const path = resolve(options.path ?? defaultDatabasePath());
  mkdirSync(dirname(path), { recursive: true });
  let connection: Database.Database | undefined;
  try {
    connection = new Database(path);
    connection.pragma("foreign_keys = ON");
    connection.pragma(`busy_timeout = ${options.busyTimeoutMs ?? 5_000}`);
    const version = (connection.prepare("SELECT sqlite_version() AS version").get() as { version: string }).version;
    const journalMode = String(connection.pragma(`journal_mode = ${supportsSafeWal(version) ? "WAL" : "DELETE"}`, { simple: true }));
    runMigrations(connection);
    const openedConnection = connection;
    return {
      connection: openedConnection,
      path,
      journalMode,
      close: () => openedConnection.close(),
    };
  } catch (error) {
    connection?.close();
    if (error instanceof StudyError) throw error;
    throw new StudyError("DATABASE_UNAVAILABLE", "The study database is unavailable.", { cause: error });
  }
}

let sharedDatabase: StudyDatabase | undefined;

export function getStudyDatabase(): StudyDatabase {
  sharedDatabase ??= openStudyDatabase();
  return sharedDatabase;
}

export function closeStudyDatabase(): void {
  sharedDatabase?.close();
  sharedDatabase = undefined;
}