/**
 * Exports the typebox schemas as
 * json declerations for the entities,
 */

import fs from "fs";
import path from "path";

const schemaMap = {};

function findGitRoot(): string | null {
  // git command is: git rev-parse --show-toplevel
  const res = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"]);

  if (res.exitCode === 0) {
    return res.stdout.toString().trim();
  } else {
    console.error("Error finding git root:", res.stderr.toString());
    return null;
  }
}

function getSchemasDir(): string {
  const gitRoot = findGitRoot();
  if (!gitRoot) {
    throw new Error("Could not find git root");
  }

  const dir = path.join(gitRoot, ".schemas");

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

async function exportSchemas() {
  const schemasDir = getSchemasDir();

  for (const [name, schema] of Object.entries(schemaMap)) {
    const schemaJson = JSON.stringify(schema, null, 2);
    const filePath = path.join(schemasDir, `${name}.schema.json`);
    await Bun.write(filePath, schemaJson);
    console.log(`Exported ${name} schema to ${filePath}`);
  }
}

exportSchemas().catch((err) => {
  console.error("Error exporting schemas:", err);
  process.exit(1);
});
