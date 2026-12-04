import { type TSchema, t } from "elysia";

import { timestampSelectColumns } from "../base_models";
import { authorSchema } from "../user_model";
import {
	likeableEntityInsertSchema,
	likeableEntitySelectSchema,
	likeableEntitySelfSelectSchema,
	likeableEntityUpdateSchema,
	multipleFileInsert,
	multipleFileSelect,
	optionalStringArray,
	paginationProperties,
} from "../utility_types";

export function buildBasePostSchema<T extends TSchema>(typeSchema: T) {
	return t.Object({
		postType: typeSchema,

		title: t.String({
			description: "The title of the post",
			minLength: 5,
			error: "Title must be at least 5 characters long",
			examples: ["My First Post", "A Day in the Life"],
		}),

		content: t.String({
			description: "The content of the post",
			minLength: 10,
			error: "Content must be at least 10 characters long",
			examples: [
				"This is the content of my first post. It's a great day to start blogging!",
				"Today I went for a walk in the park and saw some beautiful flowers.",
			],
		}),

		searchTags: optionalStringArray("The search tags for the post"),
	});
}

export function buildPostInsertSchema<T extends TSchema>(typeSchema: T) {
	const basePostSchema = buildBasePostSchema(typeSchema);
	return t.Object({
		...basePostSchema.properties,
		...likeableEntityInsertSchema.properties,

		images: multipleFileInsert("For all images posted"),
	});
}

export function buildPostUpdateSchema<T extends TSchema>(typeSchema: T) {
	const basePostSchema = buildBasePostSchema(typeSchema);
	return t.Partial(
		t.Object({
			...basePostSchema.properties,
			...likeableEntityUpdateSchema.properties,
		}),
	);
}

export function buildBasePostSelectSchema<T extends TSchema>(typeSchema: T) {
	const basePostSchema = buildBasePostSchema(typeSchema);
	return t.Object({
		...basePostSchema.properties,
		...timestampSelectColumns,
		...likeableEntitySelectSchema.properties,
		images: multipleFileSelect("For all images posted"),
	});
}

export function buildPostSelfSelectSchema<T extends TSchema>(typeSchema: T) {
	const baseSelectSchema = buildBasePostSelectSchema(typeSchema);
	return t.Object({
		...baseSelectSchema.properties,
		...likeableEntitySelfSelectSchema.properties,
	});
}

export function buildPostSchema<T extends TSchema>(typeSchema: T) {
	const baseSelectSchema = buildBasePostSelectSchema(typeSchema);
	return t.Object(
		{
			...baseSelectSchema.properties,
			author: authorSchema,
		},
		{
			additionalProperties: false,
		},
	);
}

export function buildArraySchema<T extends TSchema>(data: T) {
	return t.Object({
		data: t.Array(data),
		...paginationProperties,
	});
}

export function buildPostArraySchema<T extends TSchema>(typeSchema: T) {
	const postSchema = buildPostSchema(typeSchema);
	return buildArraySchema(postSchema);
}

export function buildPostSelfSelectArraySchema<T extends TSchema>(typeSchema: T) {
	const postSelfSelectSchema = buildPostSelfSelectSchema(typeSchema);
	return buildArraySchema(postSelfSelectSchema);
}
