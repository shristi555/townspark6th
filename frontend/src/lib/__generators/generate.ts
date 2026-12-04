import path from "path";

import { projectRoot } from "./file_scanners";
import {
	AdminProvidedLikeableTemplateGenerator,
	AdminProvidedTemplateGenerator,
} from "./template_generators/admin_provided_service_generator";
import { ApplyableTemplateGenerator } from "./template_generators/applyable_service_generator";
import { LikeableTemplateGenerator } from "./template_generators/likeable_service_generators";
import {
	type TemplateGenerator,
	CrudTemplateGenerator,
} from "./template_generators/template_generator";

const models = ["package", "guide", "posts", "photos", "story", "destination"] as const;
type PossibleModels = (typeof models)[number];

export type ConfigType =
	| "crud"
	| "likeable"
	| "applyable"
	| "admin_provided"
	| "admin_provided_likeable";

const modelTypes: Record<PossibleModels, ConfigType> = {
	package: "admin_provided",
	guide: "applyable",
	posts: "likeable",
	photos: "likeable",
	story: "likeable",
	destination: "admin_provided_likeable",
};

async function generateFilesForModel(model: PossibleModels) {
	const type_ = modelTypes[model];

	let generator: TemplateGenerator;

	switch (type_) {
		case "crud":
			generator = new CrudTemplateGenerator(model);
			break;
		case "applyable":
			generator = new ApplyableTemplateGenerator(model);
			break;
		case "admin_provided":
			generator = new AdminProvidedTemplateGenerator(model);
			break;
		case "admin_provided_likeable":
			generator = new AdminProvidedLikeableTemplateGenerator(model);
			break;
		case "likeable":
			generator = new LikeableTemplateGenerator(model);
			break;
		default:
			throw new Error(`Unknown config type: ${JSON.stringify(type_)}`);
	}

	const savePath = path.join(projectRoot, "src", "services", `${model}-service.ts`);
	await generator.saveCode(savePath);
}

async function main() {
	const generationPromises = models.map((model) => generateFilesForModel(model));
	await Promise.all(generationPromises);
}

try {
	await main();
	console.log("All files generated successfully.");
} catch (error) {
	console.error("Error generating files:", error);
}
