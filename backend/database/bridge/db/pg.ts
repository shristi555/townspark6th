import * as schema from "@database/tables";
import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set in the environment variables");
}

const client = new SQL(databaseUrl, {
  prepare: true,
  max: 25,

  // This prevents firewalls/cloud providers from killing them forcefully
  idleTimeout: 30,
});

export const db = drizzle(client, {
  schema: schema,
});

export async function verifyDbConnection() {
  try {
    await client`SELECT 1`;
    console.log("Database connection successful");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}

export { schema };

export type DB = typeof db;
// Extract the arguments of db.transaction: [transaction: (tx: SQLiteTransaction<...>) => T, config?: ...]
type TransactionCallback = Parameters<(typeof db)["transaction"]>[0];

// Extract the first argument (tx) of that callback
export type DbTransaction = Parameters<TransactionCallback>[0];
