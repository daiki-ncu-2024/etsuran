import path from "node:path";
import Database from "better-sqlite3";

export type AccountRole = "admin" | "staff" | "none";

export type AccountRow = {
  user_id: string;
  password: string;
  role: AccountRole;
};

export type CustomerRow = {
  customer_id: string;
  name: string;
  address: string | null;
  favorite_food: string | null;
};

const globalForDb = globalThis as typeof globalThis & {
  __etsuranDb?: Database.Database;
  __etsuranDbPath?: string;
};

function resolveDbPath(): string {
  const configured = process.env.DB_PATH?.trim();
  if (!configured) {
    throw new Error("DB_PATH environment variable is not set");
  }
  return path.resolve(process.cwd(), configured);
}

export function getDb(): Database.Database {
  const dbPath = resolveDbPath();

  if (globalForDb.__etsuranDb && globalForDb.__etsuranDbPath === dbPath) {
    return globalForDb.__etsuranDb;
  }

  if (globalForDb.__etsuranDb) {
    globalForDb.__etsuranDb.close();
  }

  const db = new Database(dbPath, { fileMustExist: true });
  globalForDb.__etsuranDb = db;
  globalForDb.__etsuranDbPath = dbPath;

  return db;
}
