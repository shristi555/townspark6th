import type { SQL } from "bun";
import { getMigrationFolder, runMigrationTask } from "./migrate.core";

export async function migratePg(
  dbUrl?: string,
  customFolder?: string,
  externalClient?: SQL,
): Promise<void> {
  const url = dbUrl || process.env.DATABASE_DIRECT_URL;
  if (!url) throw new Error("DATABASE_DIRECT_URL is not set.");

  const folder = getMigrationFolder("postgres", customFolder);
  let client = externalClient;

  await runMigrationTask(
    "postgres",
    folder,
    async () => {
      const [{ SQL }, { drizzle }, { migrate }] = await Promise.all([
        import("bun"),
        import("drizzle-orm/bun-sql"),
        import("drizzle-orm/bun-sql/migrator"),
      ]);

      if (!client) {
        client = new SQL(url, { max: 1, idleTimeout: 5 });
      }

      await migrate(drizzle(client), { migrationsFolder: folder });
    },
    async () => {
      if (!externalClient && client) {
        await client.close();
        client = undefined;
      }
    },
  );
}
