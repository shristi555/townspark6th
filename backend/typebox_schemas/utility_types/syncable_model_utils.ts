import { type Static, t } from "elysia";
import { booleanIndicator } from "./boolean_model_utils";
import { numericValue } from "./number_model_utils";
import { dateTime, optional, uuid } from "./utility_models";

type TObjectProperties = Parameters<typeof t.Object>[0];
type TObjectOptions = NonNullable<Parameters<typeof t.Object>[1]>;

export type SyncableObjectOptions = TObjectOptions & {
  /** Used in sync field descriptions. Falls back to `title`, `$id`, or `"specific entity"`. */
  entityName?: string;
};

export function buildSyncableProperties(name: string = "specific entity") {
  return {
    id: uuid(`The unique identifier of the ${name}`),

    isDeleted: booleanIndicator(`Whether the ${name} is deleted or not`),
    deletedAt: optional(dateTime(`If the item is deleted, the date and time when it was deleted`)),
    isSynced: booleanIndicator(`Whether the ${name} is synced with the server or not`, false),
    lastSyncedAt: optional(
      dateTime(
        `If this ${name} is synced, the date and time when it was last synced with the server`,
      ),
    ),
    syncVersion: numericValue({
      description: `The unique number acting as the id for the sync issue/conflict when syncing ${name} with the server`,
    }),

    createdAt: dateTime("when the record was created"),
    updatedAt: dateTime("when the record was last updated"),
  };
}

export function buildSyncableEntitySchema(
  name: string = "specific entity",
  options?: TObjectOptions,
) {
  return t.Object(buildSyncableProperties(name), options);
}

export const syncMetaSchema = buildSyncableEntitySchema("specific entity", {
  $id: "SyncMeta",
  title: "SyncMeta",
});

export type SyncMeta = Static<typeof syncMetaSchema>;

export function syncableObject<T extends TObjectProperties>(
  properties: T,
  options?: SyncableObjectOptions,
) {
  const { entityName, ...objectOptions } = options ?? {};
  const name = entityName ?? objectOptions.title ?? objectOptions.$id ?? "specific entity";

  return t.Object(
    {
      ...buildSyncableProperties(name),
      ...properties,
    },
    {
      ...objectOptions,
      type: "DatabaseEntity",
    },
  );
}

// const testSchema = syncableObject(
//   {
//     name: t.String({ description: "The name of the entity" }),
//     age: t.Number({ description: "The age of the entity" }),
//     sex: t.UnionEnum(["male", "female", "other"]),
//   },
//   {
//     title: "Test Entity",
//     description: "A test entity that is syncable",
//   },
// );

// type TestEntity = Static<typeof testSchema>;
