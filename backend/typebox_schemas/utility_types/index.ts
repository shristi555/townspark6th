import Elysia, { t, type Static, type TSchema } from "elysia";

import { deleteResponseSchema } from "./crud_types";
import { geometryElysiaModels } from "./geometry_model";
import { paginationElysiaModels } from "./pagination_models";
import { optional, tstzRangeSchema, uuid } from "./utility_models";

export * from "./boolean_model_utils";
export * from "./crud_types";
export * from "./geometry_model";
export * from "./number_model_utils";
export * from "./pagination_models";
export * from "./reference_utility";
export * from "./utility_models";

const idParamSchema = t.Object({
	id: uuid("the unique id to identify the object"),
});

const storageKeySchema = t.Object({
	storageKey: t.String({
		description: "The storage key of the media file.",
		examples: ["/images/abc123.jpg", "/user/avatars/123/xyz789.png"],
	}),
});

const MAX_IMAGE_SIZE_IN_BYTES = process.env.MAX_IMAGE_SIZE_MB
	? parseInt(process.env.MAX_IMAGE_SIZE_MB) * 1024 * 1024
	: 10 * 1024 * 1024; // default to 10Mb if not given

const CLEAN_FOR_RE =
	/^\s*(?:for(?:$|[\s_-]+|(?=[A-Z0-9])))?|[^a-zA-Z0-9]+([a-zA-Z0-9])|[^a-zA-Z0-9]+/g;

function cleanFor(forItem: string): string {
	const result = forItem.replace(CLEAN_FOR_RE, (_, chr: string | undefined) =>
		chr ? chr.toUpperCase() : "",
	);

	return result.charAt(0).toUpperCase() + result.slice(1);
}

export function imageInsert(forItem: string) {
	const forWhat = cleanFor(forItem);
	return t.File({
		description: `The image file for ${forWhat}`,
		maxSize: MAX_IMAGE_SIZE_IN_BYTES,
	});
}

export function multipleImageInsert(forItem: string) {
	const forWhat = cleanFor(forItem);
	return t.Files({
		description: `The image file for ${forWhat}`,
		maxSize: MAX_IMAGE_SIZE_IN_BYTES,
	});
}

export function imageSelect(forItem: string) {
	const forWhat = cleanFor(forItem);

	return t.String({
		description: `The storageKey (bucket key) of the image for ${forWhat}, relative to cdn/public bucket`,
		examples: ["users/avatars/EPvaypXnZYNE7oEeLUsnDi6j8wZIWK2GXDEZeMOtrOU=.webp"],
	});
}

export function multipleImageSelect(forItem: string) {
	const selectSchema = imageSelect(forItem);
	return t.Array(selectSchema, {
		description: `Array of storageKeys (bucket keys) of the images for ${cleanFor(forItem)}, relative to cdn/public bucket`,
	});
}

/**
 * The schema for minimal user profile,
 * it is enough just to show the user name, id and profile picture in the ui card
 * must not contain any internal details
 */
export const userProfileSchema = t.Object(
	{
		name: t.String({
			description: "The full name of the user",
		}),
		id: t.String({
			description: "The id of the user",
		}),
		image: optional(imageSelect("for reporter profile picture")),
	},
	{
		$id: "UserProfile",
		description: "The minimal user profile for showing in the ui cards ",
	},
);

export type UserProfile = Static<typeof userProfileSchema>;

export type StripNeverProps<T> = {
	[K in keyof T as [T[K]] extends [never] ? never : K]: T[K];
};

// export type Infer<T extends TSchema> = StripNeverProps<Static<T>>;
export type Infer<T extends TSchema> = Static<T>;

export const elysiaUtilityModels = new Elysia({
	name: "elysia-utility-models",
})
	.use(paginationElysiaModels)
	.use(geometryElysiaModels)
	.model({
		IdParam: idParamSchema,
		StorageKeyParam: storageKeySchema,
		TstzRange: tstzRangeSchema,
		UserProfile: userProfileSchema,
		DeleteResponse: deleteResponseSchema,
	});

export function capitalize(str: string): string {
	if (!str) return "";
	return str[0]!.toUpperCase() + str.slice(1);
}
