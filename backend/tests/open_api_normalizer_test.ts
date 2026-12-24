import { describe, expect, it } from "bun:test";

import { normalizeOpenApiSpec } from "../src/open_api_normalizer";

describe("normalizeOpenApiSpec — tuple normalization", () => {
	it("normalizes heterogeneous Draft-07 tuples into valid OpenAPI 3.0.3 with x-tuple-items", () => {
		const spec = {
			openapi: "3.0.3",
			components: {
				schemas: {
					Latitude: { type: "number", minimum: -90, maximum: 90 },
					Longitude: { type: "number", minimum: -180, maximum: 180 },
					LatLong: {
						$id: "LatLong",
						type: "array",
						items: [{ $ref: "Latitude" }, { $ref: "Longitude" }],
						additionalItems: false,
						minItems: 2,
						maxItems: 2,
					},
				},
			},
		};

		const normalized = normalizeOpenApiSpec(spec) as {
			components: { schemas: { LatLong: Record<string, unknown> } };
		};
		const latLong = normalized.components.schemas.LatLong;

		expect(latLong.additionalItems).toBeUndefined();
		expect(latLong.minItems).toBe(2);
		expect(latLong.maxItems).toBe(2);
		expect(latLong.items).toEqual({
			oneOf: [
				{ $ref: "#/components/schemas/Latitude" },
				{ $ref: "#/components/schemas/Longitude" },
			],
		});
		expect(latLong["x-tuple-items"]).toEqual([
			{ $ref: "#/components/schemas/Latitude" },
			{ $ref: "#/components/schemas/Longitude" },
		]);
	});

	it("normalizes homogeneous Draft-07 tuples into a single items schema without x-tuple-items", () => {
		const spec = {
			openapi: "3.0.3",
			components: {
				schemas: {
					Pair: {
						type: "array",
						items: [{ type: "number" }, { type: "number" }],
						additionalItems: false,
						minItems: 2,
						maxItems: 2,
					},
				},
			},
		};

		const normalized = normalizeOpenApiSpec(spec) as {
			components: { schemas: { Pair: Record<string, unknown> } };
		};
		const pair = normalized.components.schemas.Pair;

		expect(pair.additionalItems).toBeUndefined();
		expect(pair.minItems).toBe(2);
		expect(pair.maxItems).toBe(2);
		expect(pair.items).toEqual({ type: "number" });
		expect(pair["x-tuple-items"]).toBeUndefined();
	});

	it("leaves regular arrays untouched", () => {
		const spec = {
			openapi: "3.0.3",
			components: {
				schemas: {
					Tags: {
						type: "array",
						items: { type: "string" },
					},
				},
			},
		};

		const normalized = normalizeOpenApiSpec(spec) as {
			components: { schemas: { Tags: Record<string, unknown> } };
		};
		expect(normalized.components.schemas.Tags).toEqual({
			type: "array",
			items: { type: "string" },
		});
	});
});
