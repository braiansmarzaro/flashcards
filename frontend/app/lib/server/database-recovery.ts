import Database from "better-sqlite3";
import { existsSync } from "node:fs";
import type { StudyDatabase } from "./database";
import { StudyError } from "./study-errors";

export const FRESH_START_CONFIRMATION_TOKEN = "RESET_LOCAL_STUDY_DATA";

function availableBackupPath(databasePath: string): string {
  const timestamp = new Date().toISOString().replaceAll(":", "-");
  let candidate = `${databasePath}.${timestamp}.backup.sqlite`;
  let suffix = 1;
  while (existsSync(candidate)) candidate = `${databasePath}.${timestamp}.${suffix++}.backup.sqlite`;
  return candidate;
}

export function createVerifiedDatabaseBackup(database: StudyDatabase): string {
  const backupPath = availableBackupPath(database.path);
  try {
    database.connection.prepare("VACUUM INTO ?").run(backupPath);
    const backup = new Database(backupPath, { readonly: true, fileMustExist: true });
    try {
      if (backup.pragma("integrity_check", { simple: true }) !== "ok") {
        throw new Error("Backup integrity check failed");
      }
    } finally {
      backup.close();
    }
    return backupPath;
  } catch (error) {
    throw new StudyError("DATABASE_UNAVAILABLE", "The study database could not be backed up.", { cause: error });
  }
}