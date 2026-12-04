import type { Static } from "elysia";
import { getSchemaValidator, t } from "elysia";

import { buildImportPathSchema, buildOperationSchema } from "../validator_utils";

export const buildBaseOperationSchema = (modelsFound: string[]) => {
	return t.Object({
		forInsert: buildOperationSchema("Insert", modelsFound),
		forUpdate: buildOperationSchema("Update", modelsFound),
		forSearchFilter: buildOperationSchema("SearchFilter", modelsFound),
		forSelect: buildOperationSchema("Select", modelsFound),
		forSelectAll: buildOperationSchema("SelectAll", modelsFound),
		forSelfSelect: buildOperationSchema("SelfSelect", modelsFound),
	});
};

export const buildBaseCrudFieldsSchema = (modelsFound: string[]) => {
	const baseOperationSchema = buildBaseOperationSchema(modelsFound);

	return t.Object({
		...baseOperationSchema.properties,
		modelName: t.String({ examples: modelsFound }),
		importPath: buildImportPathSchema(modelsFound),
	});
};

export function buildConfigSchema(modelsFound: string[]) {
	const schema = buildBaseCrudFieldsSchema(modelsFound);
	return schema;
}

export type TemplateConfig = Static<ReturnType<typeof buildBaseCrudFieldsSchema>>;
export type CrudModelNamesMap = Static<ReturnType<typeof buildBaseOperationSchema>>;

const configSchema = buildConfigSchema([]);
const validator = getSchemaValidator(configSchema);

export abstract class TemplateConfigValidator {
	abstract get configName(): string;

	validate(rawConfig: unknown): TemplateConfig {
		const configObj: unknown = JSON.parse(JSON.stringify(rawConfig));
		const result = validator.parse(configObj);
		return result;
	}
}
