import Elysia, { t, type Static, type TSchema } from "elysia";

import { adminApprovalSchema, deleteResponseSchema, successResponseSchema } from "./crud_types";
import { imageSelect } from "./file_models";
import { geometryElysiaModels } from "./geometry_model";
import { paginationElysiaModels } from "./pagination_models";
import { optional, tstzRangeSchema, uuid } from "./utility_models";

export * from "./boolean_model_utils";
export * from "./crud_types";
export * from "./file_models";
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
		SuccessResponse: successResponseSchema,
		AdminApproval: adminApprovalSchema,
	});

export function capitalize(str: string): string {
	if (!str) return "";
	return str[0]!.toUpperCase() + str.slice(1);
}
