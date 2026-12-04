import { type Static, t } from "elysia";

import { timestampSelectColumns } from "./base_models";
import { possiblePackageTypes } from "./enums_possible_values";
import {
	adminProvidedEntitySchema,
	fileInsert,
	multipleFileInsert,
	paginationProperties,
	tripInsertSchema,
	tripSelectSchema,
	tripUpdateSchema,
	tstzRangeSchema,
	uuid,
} from "./utility_types";

export const packageTypeSchema = t.UnionEnum(possiblePackageTypes, {
	description: "The type of the package, either destination or activity",
});

export const basePackageSchema = t.Object({
	actualPrice: t.Numeric({
		description: "The actual price of the package",
		minimum: 0,
		examples: [100, 200, 300],
	}),

	discountedPrice: t.Optional(
		t.Numeric({
			description: "The discounted price of the package, (if any)",
			minimum: 0,
			examples: [80, 150, 250],
		}),
	),

	tripPeriod: tstzRangeSchema,
	discountPeriod: t.Optional(tstzRangeSchema),

	type: packageTypeSchema,
	...adminProvidedEntitySchema.properties,
});

export type BasePackage = Static<typeof basePackageSchema>;

export const packageInsertSchema = t.Object({
	...tripInsertSchema.properties,
	...basePackageSchema.properties,
});
export type PackageInsert = Static<typeof packageInsertSchema>;

export const packageUpdateSchema = t.Object({
	...tripUpdateSchema.properties,
	...basePackageSchema.properties,
	additionalImages: multipleFileInsert("During update also it is mandatory"),
	featuredImage: fileInsert("During update also it is mandatory"),
});
export type PackageUpdate = Static<typeof packageUpdateSchema>;

export const basePackageSelectSchema = t.Object({
	...basePackageSchema.properties,
	...tripSelectSchema.properties,
	...timestampSelectColumns,

	id: uuid("the unique identifier of the package"),

	totalDays: t.Number({
		description: "The total number of days for the package",
		minimum: 1,
		examples: [3, 5, 7],
	}),

	discountPercentage: t.Nullable(
		t.Number({
			description: "The discount percentage of the package, (if any)",
			minimum: 0,
			maximum: 100,
			examples: [10, 20, 30],
		}),
	),

	discountedPrice: t.Nullable(
		t.Number({
			description: "The discounted price of the package, (if any)",
			minimum: 0,
			examples: [80, 150, 250],
		}),
	),

	discountPeriod: t.Nullable(tstzRangeSchema),
});
export type BasePackageSelect = Static<typeof basePackageSelectSchema>;

/**
 * THe minimal schema to select just those field enough to draw the Ui
 * for now it includes same as basePackageSelectSchema, but in future it may be different
 */
export const packageSchema = t.Object({
	...basePackageSelectSchema.properties,
	id: uuid("The uuid of package"),

	...timestampSelectColumns,
});
export type Package = Static<typeof packageSchema>;

export const packageArraySchema = t.Object({
	data: t.Array(
		t.Object({
			...packageSchema.properties,
			...tripSelectSchema.properties,
		}),
	),
	...paginationProperties,
});

export type PackageArray = Static<typeof packageArraySchema>;
