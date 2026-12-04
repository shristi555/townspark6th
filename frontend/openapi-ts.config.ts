// openapi-ts.config.ts
import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "../swagger_clean.json",
	output: "src/lib/api/generated",
	plugins: [
		{
			name: "zod",
			requests: true,
			responses: false,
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
			},
		},
	],
});
