import { existsSync } from "fs";
import path from "path";

import { t } from "elysia";

export type OperationType = "Insert" | "Update" | "SearchFilter" | "Select" | "SelectAll";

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

function operationSchema(operation: OperationType, modelsFound: string[]) {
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

function importPathSchema(modelsFound: string[]) {
	const examples = modelsFound.map((importPath) => {
		return `@database/typebox_types/${importPath}_model`;
	});

	return t.String({
		description: "The import path for the model, must be relative to the project root",
		examples,
	});
}

function isInsideMonorepo(gitRoot: string): boolean {
	const backendPath = path.join(gitRoot, "backend");
	const frontendPath = path.join(gitRoot, "frontend");

	return existsSync(backendPath) && existsSync(frontendPath);
}

function findGitRoot(): string {
	const root = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], { stdout: "pipe" })
		.stdout.toString()
		.trim();

	if (root === "") {
		throw new Error("Git root not found. Make sure you are in a Git repository.");
	}

	const foundRoot = path.resolve(root);
	// if the root has frontend and backend both directory then it is a monorepo so we return just the backend
	if (isInsideMonorepo(foundRoot)) {
		return path.join(foundRoot, "backend");
	}
	return foundRoot;
}

const gitRoot = findGitRoot();

function scanDirectoryForFiles(folderToScan: string, pattern: string): string[] {
	const directories = Array.from(
		new Bun.Glob(pattern).scanSync({
			cwd: folderToScan,
			onlyFiles: false,
			absolute: true,
		}),
	);

	return directories;
}

async function scanTypeboxTypesDir(dir: string): Promise<string[]> {
	const typesDir = path.join(dir, "database", "typebox_types");

	const files = scanDirectoryForFiles(typesDir, "**/*_model.ts").map((file) => {
		const relativePath = path.relative(typesDir, file);
		return relativePath.replace(/\\/g, "/").replace(/_model\.ts$/, ""); // normalize removing the extension and _model suffix
	});
	return files;
}
