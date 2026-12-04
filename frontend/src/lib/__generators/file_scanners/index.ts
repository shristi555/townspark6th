import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export * from "./file_writer";

export type WorkspaceTarget = "frontend" | "backend";

const CONFIG_FILE_TO_TYPE = {
	"crud.config.json": "crud",
	"likeable.config.json": "likeable",
	"applyable.config.json": "applyable",
	"admin_provided.config.json": "admin_provided",
	"admin_provided_likeable.config.json": "admin_provided_likeable",
} as const;

export type ConfigFileName = keyof typeof CONFIG_FILE_TO_TYPE;
export type ConfigType = (typeof CONFIG_FILE_TO_TYPE)[ConfigFileName];

const CONFIG_TYPE_BY_FILENAME: ReadonlyMap<string, ConfigType> = new Map(
	Object.entries(CONFIG_FILE_TO_TYPE),
);

const IGNORED_DIRS: ReadonlySet<string> = new Set([
	"node_modules",
	".git",
	"dist",
	".next",
	"__generators",
]);

export type FileScannerResult = {
	configFilePath: string;
	featureDir: string;
	serviceFilePath: string;
	modelName: string;
	configType: ConfigType;
};

function isDirectory(targetPath: string): boolean {
	try {
		return statSync(targetPath).isDirectory();
	} catch {
		return false;
	}
}

export function resolveProjectRoot(
	target: WorkspaceTarget = "frontend",
	startDir: string = process.cwd(),
): string {
	let currentDir = path.resolve(startDir);
	let fallbackPackageRoot: string | null = null;

	while (true) {
		if (
			isDirectory(path.join(currentDir, "backend")) &&
			isDirectory(path.join(currentDir, "frontend"))
		) {
			return path.join(currentDir, target);
		}

		if (existsSync(path.join(currentDir, ".git"))) {
			return currentDir;
		}

		if (fallbackPackageRoot === null && existsSync(path.join(currentDir, "package.json"))) {
			fallbackPackageRoot = currentDir;
		}

		const parentDir = path.dirname(currentDir);
		if (parentDir === currentDir) break;
		currentDir = parentDir;
	}

	if (fallbackPackageRoot !== null) {
		return fallbackPackageRoot;
	}

	throw new Error(
		`Project root not found from "${startDir}". Run inside a Git repository or project directory.`,
	);
}

export const projectRoot = resolveProjectRoot("frontend");
export const servicesDir = path.join(projectRoot, "src", "services");

export function scanForConfigs(targetDir: string = servicesDir): FileScannerResult[] {
	const rootDir = path.resolve(targetDir);

	if (!isDirectory(rootDir)) {
		throw new Error(`Services directory not found: "${rootDir}"`);
	}

	const results: FileScannerResult[] = [];
	const stack: string[] = [rootDir];

	let currentDir: string | undefined;
	while ((currentDir = stack.pop()) !== undefined) {
		const entries = readdirSync(currentDir, { withFileTypes: true });
		let foundConfigInDir: string | null = null;

		for (const entry of entries) {
			if (entry.isDirectory()) {
				if (!IGNORED_DIRS.has(entry.name)) {
					stack.push(path.join(currentDir, entry.name));
				}
				continue;
			}

			if (!entry.isFile()) continue;

			const configType = CONFIG_TYPE_BY_FILENAME.get(entry.name);
			if (configType === undefined) continue;

			if (foundConfigInDir !== null) {
				throw new Error(
					`Multiple config files in "${currentDir}": "${foundConfigInDir}" and "${entry.name}".`,
				);
			}
			foundConfigInDir = entry.name;

			results.push({
				configFilePath: path.join(currentDir, entry.name),
				featureDir: currentDir,

				serviceFilePath: path.join(currentDir, "index.ts"),
				modelName: path.basename(currentDir),
				configType,
			});
		}
	}

	results.sort((a, b) => a.configFilePath.localeCompare(b.configFilePath));
	return results;
}
