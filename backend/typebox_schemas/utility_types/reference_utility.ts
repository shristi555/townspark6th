import {
  type SchemaOptions,
  type TNever,
  type TObject,
  type TProperties,
  type TUnsafe,
} from "@sinclair/typebox";
import { type Static, type TSchema, t } from "elysia";
import type { TEnumValue, TUnionEnum } from "elysia/type-system/types";
import { paginationMetaSchema } from "./pagination_models";

type EnumTuple = readonly [TEnumValue, ...TEnumValue[]];

export interface EnumReferenceOptions<T extends TUnionEnum<EnumTuple>> extends Omit<
  SchemaOptions,
  "default"
> {
  default?: T["enum"][number];
}

type ReferenceOptions<T extends TSchema> =
  T extends TUnionEnum<EnumTuple> ? EnumReferenceOptions<T> : SchemaOptions;

type ReferenceSchema<T extends TSchema> = TUnsafe<Static<T>> &
  (T extends TUnionEnum<infer Values> ? { default?: Values[number] } : unknown);

/**
 * Creates a reference to another schema.
 * makes the schema reusable and referencable in other schemas
 *
 * @param schema the schema to refer to
 * @returns a reference to the schema
 *
 * @throws error if the schema does not have an $id
 *
 * ### Note
 * - the referenced schema must have an $id, otherwise it will throw an error
 */
export function Ref<T extends TSchema>(
  schema: T,
  options?: ReferenceOptions<NoInfer<T>>,
): ReferenceSchema<T> {
  if (!schema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  return t.Unsafe<Static<T>>(t.Ref(schema.$id!, options)) as ReferenceSchema<T>;
}

// export function EnumRef<T extends TUnionEnum<EnumTuple>>(
//   enumSchema: T,
//   options?: EnumReferenceOptions<T>,
// ) {
//   return Ref(enumSchema, options);
// }

/**
 * A helper utility for making the list of the given schema,
 *
 * ### Note:
 * - this is meant to be used with just the select schema, i.e `${modelName}Schema` better not use with, insert or updateBody schema
 * - the passed schema must have a `$id`, otherwise it will throw an error in runtime init,
 *
 * ### Features
 * - deterministic schema, no matter how many time called same payload gives same answer,
 * - calling multiple time will also reference to the same schema id, so no duplicate schema
 *
 * ### Why is it needed ?
 * - it reduces the boiler plate code,
 * - we dont have to manually create id and titles,
 * - helps the pagination method to also be clean, just pass schema and all is auto made
 *
 *
 * @param schema the main select schema
 * @returns
 */
export function listOfObject<T extends TSchema>(schema: T) {
  if (!schema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  const arrayId = `${schema.$id}List`;

  return t.Array(Ref(schema), {
    description: `The list of ${schema.$id}, with individual items of ${schema.$id}`,
    $id: arrayId,
    title: arrayId,
  });
}

// type TObjectProperties = Parameters<typeof t.Object>[0];
type TObjectOptions = NonNullable<Parameters<typeof t.Object>[1]>;

export function withPagination<T extends TSchema>(mainSchema: T, options?: TObjectOptions) {
  if (!mainSchema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  const listSchema = t.Array(Ref(mainSchema));
  const parentId = mainSchema.$id;
  const resultId = `${parentId}SearchResult` as const;

  return t.Object(
    {
      meta: Ref(paginationMetaSchema),
      data: listSchema,
    },
    {
      $id: resultId,
      title: resultId,
      description: `The search result of ${parentId} with pagination meta attached, its data field is the list of ${parentId}`,
      ...options,
    },
  );
}

const forbiddenField = (field: string) =>
  t.Never({
    error: `'${field}' is not allowed in update payloads`,
  });

const FORBIDDEN_UPDATE_KEYS = ["id", "createdAt", "updatedAt"] as const;
type ForbiddenUpdateKey = (typeof FORBIDDEN_UPDATE_KEYS)[number];

type UpdateProperties<P extends TProperties> = Omit<P, ForbiddenUpdateKey> & {
  [K in Extract<keyof P, ForbiddenUpdateKey>]: TNever;
};

function omitForbidden<P extends TProperties>(properties: P): Omit<P, ForbiddenUpdateKey> {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = properties;
  return rest;
}

export function buildUpdateSchema<P extends TProperties>(
  schema: TObject<P>,
  options?: TObjectOptions,
) {
  if (!schema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  const baseId = schema.$id.replace(/InsertBody$/, "");
  const resultId = `${baseId}UpdateBody`;

  const forbidden: Partial<Record<ForbiddenUpdateKey, TNever>> = {};
  for (const key of FORBIDDEN_UPDATE_KEYS) {
    if (key in schema.properties) {
      forbidden[key] = forbiddenField(key);
    }
  }

  const properties = Object.assign(
    {},
    omitForbidden(schema.properties),
    forbidden,
  ) as UpdateProperties<P>;

  return t.Partial(t.Object(properties), {
    $id: resultId,
    title: resultId,
    description: `Model for updating a ${baseId} entity, all fields are optional`,
    ...options,
  });
}
