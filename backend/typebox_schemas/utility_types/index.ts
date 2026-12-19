import Elysia, { t } from "elysia";
import { paginationElysiaModels } from "./pagination_models";
import { Ref } from "./reference_utility";
import { syncMetaSchema } from "./syncable_model_utils";
import { tstzRangeSchema, uuid } from "./utility_models";

export * from "./boolean_model_utils";
export * from "./number_model_utils";
export * from "./pagination_models";
export * from "./reference_utility";
export * from "./utility_models";

const idParamSchema = t.Object({
  id: uuid("the unique id to identify the object"),
});

const storageKeySchema = t.Object({
  storageKey: t.String({
    description: "The storage key of the media file.",
    examples: ["/images/abc123.jpg", "/user/avatars/123/xyz789.png"],
  }),
});

export const elysiaUtilityModels = new Elysia({
  name: "elysia-utility-models",
})
  .use(paginationElysiaModels)
  .model({
    IdParam: idParamSchema,
    StorageKeyParam: storageKeySchema,
    SyncMeta: syncMetaSchema,
    SyncMetaArray: t.Array(Ref(syncMetaSchema)),
    TstzRange: tstzRangeSchema,
  });

export function capitalize(str: string): string {
  if (!str) return "";
  return str[0]!.toUpperCase() + str.slice(1);
}
