import type { Static } from "elysia";
import { t } from "elysia";

import { issueCategorySummarySchema } from "./category_model";
import { themePreferenceSchema, userRoleSchema } from "./enums";
import { municipalitySummarySchema, wardSummarySchema } from "./location_model";
import {
	fileSelect,
	paginationProperties,
	paginationRequestProperties,
	uuid,
} from "./utility_types";

const phoneE164Field = t.String({
	maxLength: 20,
	pattern: "^\\+[1-9]\\d{6,14}$",
	description: "Normalized phone number in E.164 international format",
	examples: ["+9779841234567"],
});

const officialTitleField = t.String({
	maxLength: 120,
	description:
		"Public municipal or civic badge title displayed on timelines and official notices",
	examples: ["Ward Municipal Officer", "Municipal Social Worker"],
});

const departmentLabelField = t.String({
	maxLength: 160,
	description: "Display desk or department label for officer actions",
	examples: ["Ward 4 Infrastructure Desk", "Water & Sanitation Division"],
});

/**
 * Publicly exposable author summary used on issue cards, timelines, and comments.
 * Does not include any sensitive account or contact information.
 */
export const authorSchema = t.Object(
	{
		id: t.String({
			description: "The id of the author",
		}),
		name: t.String({
			description: "The name of the author",
			examples: ["John Doe", "Jane Smith"],
		}),
		image: t.Nullable(fileSelect("For the user profile picture")),
		role: t.Optional(userRoleSchema),
		officialTitle: t.Optional(t.Nullable(officialTitleField)),
	},
	{ description: "Public author profile shown on civic issues, updates, and comments" },
);

export const userProfileSchema = t.Object(
	{
		userId: t.String({
			description: "Better Auth user identifier owning this profile",
		}),
		phoneE164: t.Nullable(phoneE164Field),
		officialTitle: t.Nullable(officialTitleField),
		homeMunicipalityId: t.Nullable(
			uuid("Optional home municipality used as the default feed locality"),
		),
		homeWardId: t.Nullable(uuid("Optional home ward displayed on the citizen profile")),
		themePreference: themePreferenceSchema,
		isActive: t.Boolean({
			default: true,
			description: "Whether the civic account is active (false if suspended)",
		}),
		lastLoginAt: t.Nullable(
			t.Date({
				description: "Timestamp of the user's most recent successful sign-in",
			}),
		),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Townspark civic user profile extending the core Better Auth user record" },
);

export const updateUserProfileBodySchema = t.Object(
	{
		phoneE164: t.Optional(t.Nullable(phoneE164Field)),
		officialTitle: t.Optional(t.Nullable(officialTitleField)),
		homeMunicipalityId: t.Optional(
			t.Nullable(uuid("Preferred default municipality for the locality feed")),
		),
		homeWardId: t.Optional(
			t.Nullable(uuid("Preferred home ward within the home municipality")),
		),
		themePreference: t.Optional(themePreferenceSchema),
	},
	{ description: "Request body for creating or updating the authenticated user's civic profile" },
);

export const officerJurisdictionSchema = t.Object(
	{
		id: uuid("Unique identifier of the officer jurisdiction assignment"),
		userId: t.String({
			description: "User identifier of the assigned officer, social worker, or admin",
		}),
		municipalityId: uuid("Municipality covered by this jurisdiction"),
		wardId: t.Nullable(
			uuid("Specific ward covered; null grants access to all wards in the municipality"),
		),
		categoryId: t.Nullable(
			uuid("Specific issue category covered; null grants access to all categories"),
		),
		departmentLabel: t.Nullable(departmentLabelField),
		canDirectOverride: t.Boolean({
			default: true,
			description:
				"Whether this officer may override issue status directly without photo proof",
		}),
		assignedById: t.Nullable(
			t.String({
				description: "Admin user identifier who granted this jurisdiction scope",
			}),
		),
		isActive: t.Boolean({
			default: true,
			description: "Whether this jurisdiction assignment is currently active",
		}),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Administrative scope assignment for municipal officers and social workers" },
);

export const officerJurisdictionDetailSchema = t.Object(
	{
		...officerJurisdictionSchema.properties,
		municipality: municipalitySummarySchema,
		ward: t.Nullable(wardSummarySchema),
		category: t.Nullable(issueCategorySummarySchema),
		officer: t.Optional(authorSchema),
		assignedBy: t.Optional(t.Nullable(authorSchema)),
	},
	{ description: "Officer jurisdiction enriched with locality, category, and user summaries" },
);

export const createOfficerJurisdictionBodySchema = t.Object(
	{
		userId: t.String({
			minLength: 1,
			description: "User identifier of the officer or social worker being assigned",
		}),
		municipalityId: uuid("Municipality assigned to this officer"),
		wardId: t.Optional(
			t.Nullable(uuid("Optional specific ward; omit or pass null for all wards")),
		),
		categoryId: t.Optional(
			t.Nullable(
				uuid("Optional specific issue category; omit or pass null for all categories"),
			),
		),
		departmentLabel: t.Optional(t.Nullable(departmentLabelField)),
		canDirectOverride: t.Optional(
			t.Boolean({
				default: true,
				description: "Grant direct status override permission without photo proof",
			}),
		),
		isActive: t.Optional(t.Boolean({ default: true })),
	},
	{ description: "Request body for assigning an administrative jurisdiction to an officer" },
);

export const updateOfficerJurisdictionBodySchema = t.Object(
	{
		wardId: t.Optional(t.Nullable(uuid("Updated ward scope or null for all wards"))),
		categoryId: t.Optional(
			t.Nullable(uuid("Updated category scope or null for all categories")),
		),
		departmentLabel: t.Optional(t.Nullable(departmentLabelField)),
		canDirectOverride: t.Optional(t.Boolean()),
		isActive: t.Optional(t.Boolean()),
	},
	{ description: "Request body for modifying or revoking an officer jurisdiction assignment" },
);

export const officerJurisdictionQuerySchema = t.Object(
	{
		userId: t.Optional(t.String({ description: "Filter jurisdictions by officer user ID" })),
		municipalityId: t.Optional(uuid("Filter jurisdictions by municipality")),
		wardId: t.Optional(uuid("Filter jurisdictions by ward")),
		categoryId: t.Optional(uuid("Filter jurisdictions by issue category")),
		isActive: t.Optional(
			t.Boolean({
				description: "Filter jurisdictions by active status",
				examples: [true],
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing officer jurisdictions" },
);

export const officerJurisdictionListResponseSchema = t.Object(
	{
		data: t.Array(officerJurisdictionDetailSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of officer jurisdiction assignments" },
);

export const fullUserProfileSchema = t.Object(
	{
		id: t.String({ description: "Unique user identifier" }),
		name: t.String({ description: "Full display name" }),
		email: t.String({ format: "email", description: "User email address" }),
		emailVerified: t.Boolean({ description: "Whether the user's email address is verified" }),
		image: t.Nullable(t.String({ description: "URL or storage path of the profile avatar" })),
		role: userRoleSchema,
		profile: t.Nullable(userProfileSchema),
		homeMunicipality: t.Nullable(municipalitySummarySchema),
		homeWard: t.Nullable(wardSummarySchema),
		jurisdictions: t.Optional(
			t.Array(officerJurisdictionDetailSchema, {
				description:
					"Active administrative jurisdictions for officers, social workers, and admins",
			}),
		),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Combined authenticated account and Townspark civic profile view" },
);

export const adminUserListQuerySchema = t.Object(
	{
		role: t.Optional(userRoleSchema),
		isActive: t.Optional(
			t.Boolean({
				description: "Filter users by active profile status",
				examples: [true],
			}),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 150,
				description: "Search users by display name or email",
				examples: ["Aarav"],
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for admin user directory listing" },
);

export const adminUpdateUserBodySchema = t.Object(
	{
		role: t.Optional(userRoleSchema),
		officialTitle: t.Optional(t.Nullable(officialTitleField)),
		isActive: t.Optional(
			t.Boolean({
				description: "Enable or suspend the civic user account",
			}),
		),
	},
	{ description: "Request body for admin updates to a user's civic role, title, or active status" },
);

export const adminUserListResponseSchema = t.Object(
	{
		data: t.Array(fullUserProfileSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of user accounts and civic profiles for admin management" },
);

export type Author = Static<typeof authorSchema>;
export type UserProfile = Static<typeof userProfileSchema>;
export type UpdateUserProfileBody = Static<typeof updateUserProfileBodySchema>;
export type OfficerJurisdiction = Static<typeof officerJurisdictionSchema>;
export type OfficerJurisdictionDetail = Static<typeof officerJurisdictionDetailSchema>;
export type CreateOfficerJurisdictionBody = Static<typeof createOfficerJurisdictionBodySchema>;
export type UpdateOfficerJurisdictionBody = Static<typeof updateOfficerJurisdictionBodySchema>;
export type OfficerJurisdictionQuery = Static<typeof officerJurisdictionQuerySchema>;
export type OfficerJurisdictionListResponse = Static<typeof officerJurisdictionListResponseSchema>;
export type FullUserProfile = Static<typeof fullUserProfileSchema>;
export type AdminUserListQuery = Static<typeof adminUserListQuerySchema>;
export type AdminUpdateUserBody = Static<typeof adminUpdateUserBodySchema>;
export type AdminUserListResponse = Static<typeof adminUserListResponseSchema>;
