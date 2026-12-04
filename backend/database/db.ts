import * as schema from "@database/tables";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set in the environment variables");
}

const client = new Database(databaseUrl.replace(/^(sqlite:\/\/|file:\/\/|file:)/, ""), {
  create: true,
});

export const db = drizzle(client, {
  schema: schema,
});

export async function initDb() {
  verifyDbConnection(); // throw if not connected

  client.run(`
    PRAGMA journal_mode       = WAL;
    PRAGMA synchronous        = NORMAL;
    PRAGMA foreign_keys       = ON; -- Disabled during Drizzle table-recreate migrations
    PRAGMA foreign_key_check;
    PRAGMA cache_size         = -16000;
    PRAGMA temp_store         = MEMORY;
    PRAGMA mmap_size          = 134217728;
    PRAGMA busy_timeout       = 5000;
    PRAGMA journal_size_limit = 67108864; -- 64 MB (plenty of disk space available)
  `);
}

export function verifyDbConnection() {
  try {
    db.run(`SELECT 1`);
    console.log("Database connection successful");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}

export type DB = typeof db;
// Extract the arguments of db.transaction: [transaction: (tx: SQLiteTransaction<...>) => T, config?: ...]
type TransactionCallback = Parameters<(typeof db)["transaction"]>[0];

// Extract the first argument (tx) of that callback
export type DbTransaction = Parameters<TransactionCallback>[0];
