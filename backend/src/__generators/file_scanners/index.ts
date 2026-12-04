import { existsSync } from "fs";
import path from "path";
export * from "./file_writer";

function isInsideMonorepo(gitRoot: string): boolean {
	const backendPath = path.join(gitRoot, "backend");
	const frontendPath = path.join(gitRoot, "frontend");

	return existsSync(backendPath) && existsSync(frontendPath);
}

export function findGitRoot(): string {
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

export async function scanAllModels(dir: string): Promise<string[]> {
	const typesDir = path.join(dir, "database", "typebox_types");

	const files = scanDirectoryForFiles(typesDir, "**/*_model.ts").map((file) => {
		const relativePath = path.relative(typesDir, file);
		return relativePath.replace(/\\/g, "/").replace(/_model\.ts$/, ""); // normalize removing the extension and _model suffix
	});
	return files;
}

const featuresDir = path.join(projectRoot, "src", "features");
const typeboxTypesDir = path.join(projectRoot, "database", "typebox_types");
const jsonSchemasDir = path.join(projectRoot, ".dev", "schemas");

const crudJsonFileName = "crud.config.json";
const applyableJsonFileName = "applyable.config.json";
const adminProvidedJsonFileName = "admin_provided.config.json";
const adminProvidedLikeableJsonFileName = "admin_provided_likeable.config.json";
const likeableJsonFileName = "likeable.config.json";

const possibleJsonFileNames = [
	crudJsonFileName,
	likeableJsonFileName,
	applyableJsonFileName,
	adminProvidedJsonFileName,
	adminProvidedLikeableJsonFileName,
] as const;

type PossibleJsonFileName = (typeof possibleJsonFileNames)[number];

const baseNameMap: Record<PossibleJsonFileName, ConfigType> = {
	"admin_provided.config.json": "admin_provided",
	"admin_provided_likeable.config.json": "admin_provided_likeable",
	"applyable.config.json": "applyable",
	"crud.config.json": "crud",
	"likeable.config.json": "likeable",
};

export function getSchemaPath(schemaName: string): string {
	const schemaFileName = `${schemaName}.schema.json`;
	const schemaPath = path.join(jsonSchemasDir, schemaFileName);
	return schemaPath;
}

export function scanAllFeaturesDirWithConfig(): string[] {
	const filePaths = getAllConfigFiles();
	// now we should return the relative paths with respect to the featuresDir
	const relativePaths = filePaths.map((filePath) => path.dirname(filePath));
	return relativePaths;
}

export function getAllConfigFiles(): string[] {
	const filePatterns = possibleJsonFileNames.map((fileName) => `**/${fileName}`);
	const filePaths = filePatterns.flatMap((pattern) =>
		scanDirectoryForFiles(featuresDir, pattern),
	);
	return filePaths;
}

export type ConfigType =
	| "crud"
	| "likeable"
	| "applyable"
	| "admin_provided"
	| "admin_provided_likeable";

export type FileScannerResult = {
	configFilePath: string;
	featureDir: string;
	modelFilePath: string;
	routesFilePath: string;

	modelName: string;

	configType: ConfigType;
};

export function getModelFilePath(configFilePath: string): string {
	const featureDir = path.dirname(configFilePath);
	const modelFilePath = path.join(featureDir, "models.ts");
	return modelFilePath;
}

export function scanForConfigs(): FileScannerResult[] {
	const configFilePaths = getAllConfigFiles();

	const results: FileScannerResult[] = configFilePaths.map((configFilePath) => {
		const featureDir = path.dirname(configFilePath);
		const modelFilePath = path.join(featureDir, "models.ts");
		const routesFilePath = path.join(featureDir, "routes.ts");

		const modelName = path.basename(featureDir); //  the feature directory name is the model name

		const baseName = path.basename(configFilePath);

		const configType = baseNameMap[baseName as PossibleJsonFileName];

		if (!configType) {
			throw new Error(`Unknown config file name: ${baseName}`);
		}

		return {
			configFilePath,
			featureDir,
			modelFilePath,
			routesFilePath,
			configType,
			modelName,
		};
	});

	return results;
}
