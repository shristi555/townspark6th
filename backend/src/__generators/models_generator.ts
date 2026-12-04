import path from "path";

import {
	type FileScannerResult,
	FileWriter,
	getSchemaPath,
	projectRoot,
	scanAllModels,
	scanForConfigs,
} from "./file_scanners";
import {
	AdminProvidedLikeableTemplateGenerator,
	AdminProvidedTemplateGenerator,
} from "./template_generators/admin_provided_service_generator";
import { ApplyableTemplateGenerator } from "./template_generators/applyable_service_generator";
import { LikeableTemplateGenerator } from "./template_generators/likeable_service_generators";
import { CrudTemplateGenerator, TemplateGenerator } from "./template_generators/template_generator";
import type { TemplateConfigValidator } from "./template_generators/validators/base";
import {
	AdminProvidedLikeableTemplateValidator,
	AdminProvidedTemplateValidator,
	ApplyableTemplateValidator,
	CrudTemplateValidator,
	LikeableTemplateValidator,
} from "./template_generators/validators/crud_validator";

async function generateFiles(scannerResult: FileScannerResult) {
	const { configType } = scannerResult;
	// oxlint-disable-next-line typescript/no-unsafe-assignment
	const rawConfig = JSON.parse(await Bun.file(scannerResult.configFilePath).text());

	let generator: TemplateGenerator;

	switch (configType) {
		case "crud":
			generator = new CrudTemplateGenerator(rawConfig);
			break;
		case "applyable":
			generator = new ApplyableTemplateGenerator(rawConfig);
			break;
		case "admin_provided":
			generator = new AdminProvidedTemplateGenerator(rawConfig);
			break;
		case "admin_provided_likeable":
			generator = new AdminProvidedLikeableTemplateGenerator(rawConfig);
			break;
		case "likeable":
			generator = new LikeableTemplateGenerator(rawConfig);
			break;
		default:
			// oxlint-disable-next-line typescript/restrict-template-expressions
			throw new Error(`Unknown config type: ${configType}`);
	}

	await generator.saveCode(scannerResult.modelFilePath, scannerResult.routesFilePath);
}

async function main() {
	const start = performance.now();

	const scannerResult = scanForConfigs();
	const foundModels = await scanAllModels(projectRoot);

	console.log("Found models:", foundModels);
	console.log("Found configs:", scannerResult);

	const generationPromises = scannerResult.map((result) => generateFiles(result));

	// oxlint-disable-next-line typescript/no-explicit-any
	const possibleTemplateValidators: TemplateConfigValidator[] = [
		CrudTemplateValidator,
		ApplyableTemplateValidator,
		AdminProvidedLikeableTemplateValidator,
		AdminProvidedTemplateValidator,
		LikeableTemplateValidator,
	];

	possibleTemplateValidators.forEach((validator) => {
		generationPromises.push(
			validator.saveJsonDeclerationSchema(foundModels, getSchemaPath(validator.configName)),
		);
	});

	await Promise.all(generationPromises);
	await generateExportFile(scannerResult);
	const end = performance.now();

	const takenTime = end - start;
	console.log(`Code generation completed in ${formatTime(takenTime)}`);
}

async function generateExportFile(scannerResult: FileScannerResult[]) {
	const exportFilePath = path.join(projectRoot, "src", "exports.ts");

	const importStatements = scannerResult.map((result) => {
		const { modelName } = result;

		const controllerName = `${TemplateGenerator.getControllerName(modelName)}`;
		const relativePath = path
			.relative(path.dirname(exportFilePath), result.routesFilePath)
			.replace(/\\/g, "/");

		return `import { ${controllerName} } from "./${relativePath.replace(/\.ts$/, "")}";`;
	});

	const mainControllerStatement = scannerResult.map((result) => {
		const controllerName = `${TemplateGenerator.getControllerName(result.modelName)}`;

		return `  .use(${controllerName})`;
	});

	const exportFileContent = `${importStatements.join("\n")}
import Elysia from "elysia";
export const mainRoutesController = new Elysia()
${mainControllerStatement.join("\n")}
`;

	await FileWriter.writeToFile(exportFilePath, exportFileContent);
}

function formatTime(ms: number): string {
	if (ms < 1000) {
		return `${Number(ms.toFixed(2))}ms`;
	}

	const seconds = Number((ms / 1000).toFixed(2));
	return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
}

await main();
