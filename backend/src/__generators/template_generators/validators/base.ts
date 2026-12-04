import type { TObject } from "@sinclair/typebox";
import type { Static } from "elysia";
import { getSchemaValidator, t } from "elysia";

import { buildImportPathSchema, buildOperationSchema } from "../validator_utils";

export const buildBaseOperationFields = (modelsFound: string[]) => ({
	forInsert: buildOperationSchema("Insert", modelsFound),
	forUpdate: buildOperationSchema("Update", modelsFound),
	forSearchFilter: buildOperationSchema("SearchFilter", modelsFound),
	forSelect: buildOperationSchema("Select", modelsFound),
	forSelectAll: buildOperationSchema("SelectAll", modelsFound),
	forSelfSelect: buildOperationSchema("SelfSelect", modelsFound),
});

export const buildBaseCrudFields = (modelsFound: string[]) => {
	return {
		...buildBaseOperationFields(modelsFound),
		modelName: t.String({ examples: modelsFound }),
		importPath: buildImportPathSchema(modelsFound),
	};
};

export function buildConfigSchema(modelsFound: string[]) {
	const schema = t.Object(buildBaseCrudFields(modelsFound));
	return schema;
}

export type BaseTSchema = TObject<ReturnType<typeof buildBaseCrudFields>>;
export type TemplateConfig = Static<BaseTSchema>;

export type CrudModelNamesMap = Static<TObject<ReturnType<typeof buildBaseOperationFields>>>;

const configSchema = buildConfigSchema([]);
const validator = getSchemaValidator(configSchema);

export abstract class TemplateConfigValidator {
	abstract get configName(): string;

	validate(rawConfig: unknown): TemplateConfig {
		const configObj: unknown = JSON.parse(JSON.stringify(rawConfig));
		const result = validator.parse(configObj);
		return result;
	}

	buildJsonDeclerationSchema(modelsFound: string[]): string {
		const schema = buildBaseCrudFields(modelsFound);
		return JSON.stringify(schema, null, 2);
	}

	async saveJsonDeclerationSchema(modelsFound: string[], filePath: string): Promise<void> {
		const schema = buildConfigSchema(modelsFound);
		const jsonSchema = JSON.stringify(schema, null, 2);
		await Bun.write(filePath, jsonSchema);
		console.log(`Saved JSON schema to ${filePath}`);
	}
}
