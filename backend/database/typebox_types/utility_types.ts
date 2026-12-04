import { type Static, t } from "elysia";
export * from "./trip_model_utils";

export function uuid(description?: string) {
	return t.String({
		format: "uuid",
		description: description ?? "The unique identifier of the item,",
		examples: ["550e8400-e29b-41d4-a716-446655440000", "550e8400-e29b-41d4-a716-446655440001"],
	});
}

export function date(whenDescription?: string, isOptional: boolean = false) {
	const suffix = isOptional
		? " (optional but must be in UTC format if given)"
		: " (in UTC format)";

	const description = whenDescription
		? `The date-time  ${whenDescription.trim()} ${suffix}`
		: `The utc date and time ${suffix}`;

	return t.Date({
		description: description,
		examples: ["Fri, 13 Nov 2026 14:17:18 GMT", "Fri, 3 Nov 2026 14:17:35 GMT"],
	});
}

export function optionalDate(description?: string) {
	return t.Optional(date(description, true));
}

export function nullableDate(description?: string) {
	return t.Nullable(date(description, true));
}

export function mustBeUndefined() {
	return t.Undefined({
		description: "this value must be undefined",
		default: undefined,
		examples: [undefined],
	});
}

/**
 * Creates a boolean type with a description and default value.
 *
 * the prefix of "A indicator" is auto attached,
 *
 *
 *
 * @param description the description of the boolean value
 * @param defaultValue the default value of the boolean value
 * @returns
 */
export function booleanIndicator(description?: string, defaultValue?: boolean) {
	return t.Boolean({
		description: description,
		default: defaultValue,
		error: "This value must be a boolean (true or false)",
		examples: defaultValue !== undefined ? [defaultValue] : [true, false],
	});
}

export function fileSelect(description?: string) {
	const desc = `The relative url, ${description?.trim()} (relative to the CDN base url)`;

	return t.String({
		description: desc,
		examples: ["avatars/dfgbjih8u83eihnude.jpg", "medicines/dfgbjih8u83eihnude.jpg"],
	});
}

export function multipleFileSelect(description?: string) {
	const desc = `The relative urls, ${description?.trim()} (relative to the CDN base url)`;

	return t.Array(t.String(), {
		description: desc,
		examples: ["avatars/dfgbjih8u83eihnude.jpg", "medicines/dfgbjih8u83eihnude.jpg"],
	});
}

export function fileInsert(description?: string) {
	const desc = `The file, ${description?.trim()} (to be uploaded to the CDN)`;

	return t.File({
		description: desc,
		default: null,
	});
}

export function multipleFileInsert(description?: string) {
	const desc = `The image files, ${description?.trim()} (to be uploaded to the CDN)`;

	return t.Files({
		description: desc,
		default: null,
	});
}

export function stringArray(description?: string) {
	return t.Array(t.String(), {
		description: description ?? "An array of strings",
		examples: ["tag1", "tag2", "tag3"],
	});
}

export function optionalStringArray(description?: string) {
	return t.Optional(
		t.Array(t.String(), {
			description: description ?? "An optional array of strings",
			examples: ["tag1", "tag2", "tag3"],
		}),
	);
}

/**
 * These are the properties that are used for to request pagination from Frontend,
 * frontend gives these data,
 * and backend attaches more of the data when responsing
 */
export const paginationRequestProperties = {
	page: t.Number({
		description: "The page of the data requested",
		default: 1,
		examples: [1, 3, 5],
		minimum: 0,
		error: "Page number cannot be negative ",
	}),

	limit: t.Number({
		description: "The limit of data to be returned",
		default: 20,
		examples: [23, 20, 43],
		minimum: 0,
		error: "Limit number cannot be negative ",
	}),
};

export const paginationProperties = {
	meta: t.Object({
		...paginationRequestProperties,

		totalPages: t.Number({
			description: "The total pages of data available",
			default: 1,
		}),

		totalItems: t.Number({
			description: "The total items of data available in the result",
		}),
		hasPreviousPage: booleanIndicator("Weather there is previous page of  data or not"),
		hasNextPage: booleanIndicator("Weather there is next page of  data or not"),
	}),
};

export type PaginationMeta = Static<typeof paginationProperties.meta>;

export const tstzRangeSchema = t.Object({
	start: t.Date({
		description: "The start of the range in UTC format",
		examples: ["Fri, 13 Nov 2026 14:17:18 GMT", "Fri, 3 Nov 2026 14:17:35 GMT"],
	}),
	end: t.Date({
		description: "The end of the range in UTC format",
		examples: ["Fri, 13 Nov 2026 14:17:18 GMT", "Fri, 3 Nov 2026 14:17:35 GMT"],
	}),
});

export type TstzRange = Static<typeof tstzRangeSchema>;

export const deleteResponseSchema = t.Object({
	success: booleanIndicator("Whether the item was deleted or not", true),
	message: t.Optional(
		t.String({
			description: "the optional message if failed",
		}),
	),
});

export type DeleteResponse = Static<typeof deleteResponseSchema>;

export const adminDeleteRequestSchema = t.Object({
	reason: t.String({
		description: "The reason for deleting the item",
		examples: ["Inappropriate content", "Violation of terms of service"],
	}),
});

export type AdminDeleteRequest = Static<typeof adminDeleteRequestSchema>;

export const adminDeleteParamsSchema = t.Object({
	id: uuid("The unique identifier of the item to be deleted"),
});

export type AdminDeleteParams = Static<typeof adminDeleteParamsSchema>;

export const toggleLikeResponseSchema = t.Object({
	isLiked: booleanIndicator("Whether the item is liked or not"),
	newLikeCount: t.Number({
		description: "The new like count after the toggle operation",
		examples: [0, 1, 2, 3],
	}),
});

export const likeCountSchema = t.Number({
	description: "The total likes for this entity",
	examples: [0, 1, 2, 3],
});

export type ToggleLikeResponse = Static<typeof toggleLikeResponseSchema>;

export const adminApplicationReviewSchema = t.Object({
	isApproved: booleanIndicator("Whether the application is approved or not"),
	reason: t.String({
		minLength: 30,
		description: "The reason for approving or rejecting the application",
		examples: ["Incomplete documents", "Violation of terms of service"],
	}),
});

export type AdminApplicationReview = Static<typeof adminApplicationReviewSchema>;

export const adminApplicationReviewResponseSchema = t.Object({
	success: booleanIndicator("Whether the application review was successful or not"),
	message: t.Optional(
		t.String({
			description: "the optional message if failed",
		}),
	),
});

export type AdminApplicationReviewResponse = Static<typeof adminApplicationReviewResponseSchema>;

const coerecedBoolean = t
	.Transform(
		t.Union([t.String(), t.Number(), t.Boolean()], {
			description: "A boolean value that can be coerced from string, number or boolean",
			error: "This value must be a boolean (true or false) or a string/number that can be coerced to boolean",
			examples: [true, false, "true", "false", 1, 0],
		}),
	)
	.Decode((value) => {
		if (typeof value == "boolean") {
			return value;
		}

		if (typeof value == "string") {
			const lower = value.toLowerCase();
			if (lower === "true" || lower === "1") {
				return true;
			} else if (lower === "false" || lower === "0") {
				return false;
			}
		}

		if (typeof value == "number") {
			if (value === 1) {
				return true;
			} else if (value === 0) {
				return false;
			}
		}

		throw new Error("Invalid boolean value");
	})
	.Encode((value) => Boolean(value));

export const likeableEntitySelectSchema = t.Object({
	id: uuid("The unique identifier of the entity"),
	totalLikes: likeCountSchema,
	// isLiked: booleanIndicator("Weather the user liked it or not "),
	isLiked: coerecedBoolean, // sqlite returns 0 or 1 for boolean, so we need to coerce it to boolean
});

export type LikeableEntitySelect = Static<typeof likeableEntitySelectSchema>;

/// The schema for inserting a new likeable entity it we should not insert any such data
export const likeableEntityInsertSchema = t.Object({});
export type LikeableEntityInsert = Static<typeof likeableEntityInsertSchema>;

/// The schema for updating a likeable entity it we should not update any such data
export const likeableEntityUpdateSchema = t.Object({});
export type LikeableEntityUpdate = Static<typeof likeableEntityUpdateSchema>;

export const likeableEntitySelfSelectSchema = t.Object({
	...likeableEntitySelectSchema.properties,
	isDeleted: coerecedBoolean,
	deleteReason: t.Optional(
		t.String({
			description: "The reason for deleting the entity",
			examples: ["Inappropriate content", "Violation of terms of service"],
		}),
	),
});

export type LikeableEntitySelfSelect = Static<typeof likeableEntitySelfSelectSchema>;

export const idParamsSchema = t.Object({
	id: uuid("The unique identifier of the entity"),
});

export type IdParams = Static<typeof idParamsSchema>;

export const searchableEntityInsertSchema = t.Object({
	searchTags: t.Array(t.String(), {
		description: "The search tags for the items, helps to rank the item in search results",
		examples: ["beach", "mountain", "city"],
	}),
});

export type SearchableEntityInsert = Static<typeof searchableEntityInsertSchema>;
export const searchableEntityUpdateSchema = t.Object({
	searchTags: t.Optional(
		t.Array(t.String(), {
			description: "The search tags for the items, helps to rank the item in search results",
			examples: ["beach", "mountain", "city"],
		}),
	),
});

export const searchableEntitySelectSchema = searchableEntityInsertSchema;
export type SearchableEntityUpdate = Static<typeof searchableEntityUpdateSchema>;
export type SearchableEntitySelect = Static<typeof searchableEntitySelectSchema>;

export const adminProvidedEntitySchema = t.Object({
	isFeatured: coerecedBoolean,
});
