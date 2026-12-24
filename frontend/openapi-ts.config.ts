// openapi-ts.config.ts
import { defineConfig, type $, type IR } from "@hey-api/openapi-ts";

const allowedImageMimes = [
	"image/jpeg",
	"image/jpg",
	"image/pjpeg",
	"image/png",
	"image/webp",
	"image/avif",
	"image/heic",
	"image/heif",
	"image/heic-sequence",
	"image/heif-sequence",
];

type SchemaWithType<
	T extends Required<IR.SchemaObject>["type"] = Required<IR.SchemaObject>["type"],
> = Omit<IR.SchemaObject, "type"> & {
	type: Extract<Required<IR.SchemaObject>["type"], T>;
};
type Ref<T> = T extends {
	["~ref"]: unknown;
}
	? T
	: {
			"~ref": T;
		};
type Ctx = { path: Ref<ReadonlyArray<string | number>> };

/**
 * the helper to get the metadata from the schema
 * it extracts OpenAPI x-* vendor extension keywords directly
 *
 * @param schema the schema to walk
 * @param key the key to get
 * @returns
 */
function getExt(schema: unknown, key: `x-${string}`): unknown {
	if (typeof schema !== "object" || schema === null) return undefined;
	return (schema as Record<string, unknown>)[key];
}

type Dollar = typeof $;

function getFieldName(ctx: Ctx) {
	// Get the current property key (e.g., "images")
	// path['~ref'] ends with 'items' (e.g., [..., 'properties', 'images', 'items'])
	// Walk backwards to skip 'items', 'properties', and numeric tuple indices

	const segments = ctx.path["~ref"];
	const fieldName =
		[...segments]
			.reverse()
			.find(
				(seg): seg is string =>
					typeof seg === "string" && seg !== "items" && seg !== "properties",
			) ?? "items";

	return fieldName;
}

function transformFileSchema($: Dollar, z: unknown, schema: SchemaWithType<"string">) {
	let chain = $(z).attr("file").call();

	const maxSize = getExt(schema, "x-max-file-size");
	if (typeof maxSize === "number") {
		chain = chain
			.attr("max")
			.call(
				$.literal(maxSize),
				$.literal(`File must be smaller than ${maxSize / 1024 / 1024} Mb`),
			);
	}

	const allowedTypes = getExt(schema, "x-allowedTypes");
	if (Array.isArray(allowedTypes)) {
		const mimes = allowedTypes.filter((m): m is string => typeof m === "string");
		if (mimes.length > 0) {
			chain = chain.attr("mime").call($.array(...mimes.map((m) => $.literal(m))));
		}
	}

	return chain;
}

export default defineConfig({
	input: "../swagger_clean.json",
	output: "./lib/api/generated",
	plugins: [
		{
			name: "zod",
			requests: true,
			responses: true,
			$resolvers: {
				array(ctx) {
					const { $, schema, symbols, plugin, applyModifiers, path, walk } = ctx;
					const { z } = symbols;

					const fieldName = getFieldName(ctx);

					const items = schema.items;
					if (!Array.isArray(items) || items.length !== 1) return;

					// oxlint-disable-next-line typescript/no-unsafe-assignment
					const itemSchema = items[0]!;
					// Note: pass [...path, 'items'] or [...path, 0] if child resolvers also inspect path
					const itemChain = applyModifiers(walk(itemSchema, { path, plugin }), {
						optional: false,
					}).chain;

					let chain = $(z).attr("array").call(itemChain);
					const maxItems = schema?.maxItems;
					if (maxItems !== undefined) {
						chain = chain
							.attr("max")
							.call(
								$.literal(maxItems),
								$.literal(`Maximum ${maxItems} ${fieldName} allowed`),
							);
					}

					const minItems = schema?.minItems;
					if (minItems !== undefined) {
						chain = chain
							.attr("min")
							.call(
								$.literal(minItems),
								$.literal(`At least ${minItems} ${fieldName} are required`),
							);
					}
					const defultValue = schema.default;
					if (defultValue) {
						chain = chain.attr("default").call($.expr(defultValue));
					}

					return chain;
				},
				string(ctx) {
					const { $, schema, symbols, plugin, path } = ctx;
					const { z } = symbols;

					if (schema.format === "binary") {
						return transformFileSchema($, z, schema);
					}
				},

				number(ctx) {
					const { $, schema, symbols } = ctx;
					const { z } = symbols;

					// Keep default bigint handling for 64-bit integer formats
					if (schema.format === "int64" || schema.format === "uint64") {
						return;
					}

					ctx.nodes.base = () => {
						const coerced = $(z).attr("coerce").attr("number").call().generic("number");
						return schema.type === "integer" ? coerced.attr("int").call() : coerced;
					};
				},
				tuple(ctx) {
					const { $, applyModifiers, path, plugin, schema, symbols, walk } = ctx;
					const rawTupleItems = (schema as Record<string, unknown>)["x-tuple-items"];
					if (!Array.isArray(rawTupleItems) || rawTupleItems.length === 0) {
						return;
					}

					const validItems = rawTupleItems.filter(
						(item): item is Record<string, unknown> =>
							typeof item === "object" && item !== null,
					);
					if (validItems.length !== rawTupleItems.length) {
						return;
					}

					const tupleElements = validItems.map((item) => {
						const itemResult = walk(item as Parameters<typeof walk>[0], {
							path,
							plugin,
						});
						return applyModifiers(itemResult, { optional: false }).chain;
					});

					return $(symbols.z)
						.attr("tuple")
						.call($.array(...tupleElements));
				},
			},
		},
	],
});
