// openapi-ts.config.ts
import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "../swagger_clean.json",
	output: "./lib/api/generated",
	plugins: [
		{
			name: "zod",
			requests: true,
			responses: true,
			$resolvers: {
				string(ctx) {
					const { $, schema, symbols } = ctx;
					if (schema.format === "binary") {
						const { z } = symbols;
						// Zod v4 (Hey API default): z.file()
						return $(z).attr("file").call();

						// If your project uses Zod v3, set compatibilityVersion: 3 above and use:
						// return $(z).attr("instanceof").call($("File"));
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
						const coerced = $(z).attr("coerce").attr("number").call();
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
