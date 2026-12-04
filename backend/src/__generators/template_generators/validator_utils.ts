import { t } from "elysia";

import path from "path";

export type OperationType =
  | "Insert"
  | "Update"
  | "SearchFilter"
  | "Select"
  | "SelectAll"
  | "SelfSelect";

export function capitalize(str: string, locale?: string): string {
  if (!str) return "";
  const [first, ...rest] = str;
  return first!.toLocaleUpperCase(locale) + rest.join("");
}

export function uncapitalize(str: string, locale?: string): string {
  if (!str) return "";
  const [first, ...rest] = str;
  return first!.toLocaleLowerCase(locale) + rest.join("");
}

export function buildOperationSchema(operation: OperationType, modelsFound: string[]) {
  const examples = modelsFound.map((model) => {
    const name = uncapitalize(model);
    if (operation == "SelectAll") {
      return `${name}ArraySchema`;
    }

    if (operation == "Select") {
      return `${name}Schema`;
    }

    return `${name}${operation}Schema`;
  });

  return t.String({
    description: `The name of the typebox schema for ${operation}, must be exported from the import path`,
    examples,
  });
}

export function buildImportPathSchema(modelsFound: string[]) {
  const examples = modelsFound.map((importPath) => {
    return `@database/typebox_types/${importPath}_model`;
  });

  return t.String({
    description: "The import path for the model, must be relative to the project root",
    examples,
  });
}

export function findGitRoot(): string {
  const root = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], { stdout: "pipe" })
    .stdout.toString()
    .trim();

  if (root === "") {
    throw new Error("Git root not found. Make sure you are in a Git repository.");
  }

  return root;
}

export const projectRoot = findGitRoot();

export function scanDirectoryForFiles(folderToScan: string, pattern: string): string[] {
  const directories = Array.from(
    new Bun.Glob(pattern).scanSync({
      cwd: folderToScan,
      onlyFiles: false,
      absolute: true,
    }),
  );

  return directories;
}

export async function scanTypeboxTypesDir(dir: string): Promise<string[]> {
  const typesDir = path.join(dir, "database", "typebox_types");

  const files = scanDirectoryForFiles(typesDir, "**/*_model.ts").map((file) => {
    const relativePath = path.relative(typesDir, file);
    return relativePath.replace(/\\/g, "/").replace(/_model\.ts$/, ""); // normalize removing the extension and _model suffix
  });
  return files;
}
