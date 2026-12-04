import type { TObject, TString } from "@sinclair/typebox";
import type { Static } from "elysia";
import { t } from "elysia";

import { buildImportPathSchema, buildOperationSchema } from "./validator_utils";

const buildBaseCrudFields = (modelsFound: string[]) => ({
	modelName: t.String({ examples: modelsFound }),
	importPath: buildImportPathSchema(modelsFound),
	forInsert: buildOperationSchema("Insert", modelsFound),
	forUpdate: buildOperationSchema("Update", modelsFound),
	forSearchFilter: buildOperationSchema("SearchFilter", modelsFound),
	forSelect: buildOperationSchema("Select", modelsFound),
	forSelectAll: buildOperationSchema("SelectAll", modelsFound),
});

export type CrudTschema = TObject<ReturnType<typeof buildBaseCrudFields>>;
export type CrudServiceConfig = Static<CrudTschema>;

export type ApplyableTschema = TObject<
	ReturnType<typeof buildBaseCrudFields> & {
		forSelfSelect: TString;
	}
>;
export type ApplyableServiceConfig = Static<ApplyableTschema>;
export type LikeableTschema = ApplyableTschema;
