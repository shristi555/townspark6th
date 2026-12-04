import { type Static, t } from "elysia";

import { timestampSelectColumns } from "./base_models";
import { authorSchema } from "./user_model";
import {
	likeableEntityInsertSchema,
	likeableEntitySelectSchema,
	likeableEntitySelfSelectSchema,
	likeableEntityUpdateSchema,
	multipleFileInsert,
	multipleFileSelect,
	optionalStringArray,
	paginationProperties,
} from "./utility_types";

const basePostSchema = t.Object({
	postType: t.Union([t.Literal("story"), t.Literal("photo")]),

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

export const postsInsertSchema = t.Object({
	...basePostSchema.properties,
	...likeableEntityInsertSchema.properties,

	images: multipleFileInsert("For all images posted"),
});
export type PostsInsert = Static<typeof postsInsertSchema>;

/**
 * We cannot update images once inserted,
 * delete and reinsert is the only way to update images
 */
export const postsUpdateSchema = t.Partial(
	t.Object({
		...basePostSchema.properties,
		...likeableEntityUpdateSchema.properties,
	}),
);
export type PostsUpdate = Static<typeof postsUpdateSchema>;

export const basePostSelectSchema = t.Object({
	...basePostSchema.properties,
	...timestampSelectColumns,
	...likeableEntitySelectSchema.properties,

	images: multipleFileSelect("For all images posted"),
});
export type BasePostSelect = Static<typeof basePostSelectSchema>;

/**
 * Shown in the user profile section
 * and is for the owner or admin only
 */
export const postsSelfSelectSchema = t.Object({
	...basePostSelectSchema.properties,
	...likeableEntitySelfSelectSchema.properties,
});
export type PostsSelfSelect = Static<typeof postsSelfSelectSchema>;

export const postsSelfSelectArraySchema = t.Object({
	data: t.Array(postsSelfSelectSchema),
	...paginationProperties,
});
export type PostsSelfSelectArray = Static<typeof postsSelfSelectArraySchema>;

/**
 * The post select schema is not simple,
 * it also includes info like, isLiked, totalLikes and author info
 */

export const postsSchema = t.Object(
	{
		...basePostSelectSchema.properties,

		author: authorSchema,
	},
	{
		additionalProperties: false,
	},
);
export type Posts = Static<typeof postsSchema>;

export const postsArraySchema = t.Object({
	data: t.Array(postsSchema),

	...paginationProperties,
});
export type PostsArray = Static<typeof postsArraySchema>;
