import { existsSync } from "node:fs";
import { join } from "node:path";

export type DbDialect = "sqlite" | "postgres";

export function resolveDbDialect(): DbDialect {
  return process.env.USE_DB === "sqlite" ? "sqlite" : "postgres";
}

export function resolveGitRoot(): string {
  const { success, stdout, stderr } = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"]);

  if (!success) {
    console.error(`[resolveGitRoot] Failed: ${stderr.toString().trim()}`);
    process.exit(1);
  }

  let root = stdout.toString().trim();

  if (!root) {
    console.error(
      "[resolveGitRoot] Failed: git rev-parse returned empty string, falling back to process.cwd()",
    );
    root = process.cwd(); // fallback to current working directory if git command fails
    process.exit(1);
  }

  if (!existsSync(join(root, "package.json"))) {
    console.error(`[resolveGitRoot] Missing package.json at: ${root}`);
    process.exit(1);
  }

  return root;
}

/**
 * Priority 1: customPath or MIGRATIONS_FOLDER env
 * Priority 2: <gitRoot>/.drizzle_mediguard in development
 * Otherwise: Hard fail
 */
export function getMigrationFolder(dialect: DbDialect, customPath?: string): string {
  const migrationDir =
    customPath ||
    process.env.MIGRATIONS_FOLDER ||
    join(resolveGitRoot(), ".drizzle_mediguard", dialect);

  if (!migrationDir || migrationDir.includes("/$bunfs/")) {
    console.error("[Migrate] Fatal: MIGRATIONS_FOLDER env is required outside dev mode.");
    process.exit(1);
  }

  if (!existsSync(migrationDir)) {
    console.error(`[Migrate:${dialect}] Fatal: Migration folder missing at ${migrationDir}`);
    process.exit(1);
  }

  return migrationDir;
}

/**
 * DRY execution wrapper for timing, error handling, resource disposal, and GC
 */
export async function runMigrationTask(
  dialect: DbDialect,
  folder: string,
  task: () => Promise<void> | void,
  cleanup?: () => Promise<void> | void,
): Promise<void> {
  console.log(`[Migrate:${dialect}] Running migrations from: ${folder}`);
  const start = performance.now();

  try {
    await task();
  } catch (error) {
    console.error(`[Migrate:${dialect}] Failed:\n`, error);
    throw error;
  } finally {
    await cleanup?.();
    Bun.gc(false);
  }

  console.log(`[Migrate:${dialect}] Completed in ${(performance.now() - start).toFixed(2)}ms`);
}
