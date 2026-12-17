import type { Static } from "elysia";
import { t } from "elysia";
import type { TUnionEnum } from "elysia/type-system/types";

export const userRoles = ["citizen", "social_worker", "municipal_officer", "admin"] as const;

export const themePreferences = ["light", "dark", "system"] as const;

export const oauthProviders = ["google"] as const;

export const issueStatuses = [
	"draft",
	"pending",
	"acknowledged",
	"in_progress",
	"resolved",
	"rejected",
] as const;

export const coReportTypes = ["co_reporter_500m", "follower"] as const;

export const updateTypes = [
	"initial_report",
	"reporter_progress",
	"community_request",
	"officer_override",
] as const;

export const progressSignals = [
	"still_active_worsened",
	"work_underway",
	"appears_resolved",
	"ongoing_repair",
	"mark_resolved",
	"escalation",
] as const;

export const verificationStatuses = ["auto_approved", "pending", "approved", "rejected"] as const;

export const rejectionReasons = [
	"insufficient_photo_proof",
	"issue_still_visible",
	"wrong_location",
	"duplicate_request",
	"other",
] as const;

export const notificationTypes = [
	"issue_acknowledged",
	"issue_status_changed",
	"co_reporter_joined",
	"update_request_submitted",
	"update_request_approved",
	"update_request_rejected",
	"official_comment_posted",
] as const;

export const userRoleSchema: TUnionEnum<typeof userRoles> = t.UnionEnum(userRoles, {
	default: "citizen",
	description: "Account role controlling portal access and official timeline/comment badges",
	examples: ["citizen", "municipal_officer"],
});

export const themePreferenceSchema: TUnionEnum<typeof themePreferences> = t.UnionEnum(
	themePreferences,
	{
		default: "system",
		description: "Persisted UI theme preference across desktop and mobile",
		examples: ["system", "light", "dark"],
	},
);

export const oauthProviderSchema: TUnionEnum<typeof oauthProviders> = t.UnionEnum(oauthProviders, {
	description: "External OAuth identity provider linked to a user account",
	examples: ["google"],
});

export const issueStatusSchema: TUnionEnum<typeof issueStatuses> = t.UnionEnum(issueStatuses, {
	default: "pending",
	description: "Official civic issue lifecycle status",
	examples: ["pending", "acknowledged", "in_progress", "resolved"],
});

export const coReportTypeSchema: TUnionEnum<typeof coReportTypes> = t.UnionEnum(coReportTypes, {
	default: "co_reporter_500m",
	description: "Distinguishes 500m duplicate confirmations from passive issue followers",
	examples: ["co_reporter_500m", "follower"],
});

export const updateTypeSchema: TUnionEnum<typeof updateTypes> = t.UnionEnum(updateTypes, {
	description: "Classification of an entry in the unified issue_updates ledger",
	examples: ["initial_report", "reporter_progress", "community_request", "officer_override"],
});

export const progressSignalSchema: TUnionEnum<typeof progressSignals> = t.UnionEnum(
	progressSignals,
	{
		description: "Reporter or community contributor progress signal for an issue update",
		examples: ["work_underway", "appears_resolved", "still_active_worsened"],
	},
);

export const verificationStatusSchema: TUnionEnum<typeof verificationStatuses> = t.UnionEnum(
	verificationStatuses,
	{
		description: "Moderation visibility state for an issue update entry",
		examples: ["auto_approved", "pending", "approved", "rejected"],
	},
);

export const rejectionReasonSchema: TUnionEnum<typeof rejectionReasons> = t.UnionEnum(
	rejectionReasons,
	{
		description:
			"Standardized reason when an officer or admin rejects a community update request",
		examples: ["insufficient_photo_proof", "issue_still_visible"],
	},
);

export const notificationTypeSchema: TUnionEnum<typeof notificationTypes> = t.UnionEnum(
	notificationTypes,
	{
		description: "Event category for in-app citizen and officer notifications",
		examples: ["issue_acknowledged", "issue_status_changed", "update_request_approved"],
	},
);

export type UserRole = Static<typeof userRoleSchema>;
export type ThemePreference = Static<typeof themePreferenceSchema>;
export type OAuthProvider = Static<typeof oauthProviderSchema>;
export type IssueStatus = Static<typeof issueStatusSchema>;
export type CoReportType = Static<typeof coReportTypeSchema>;
export type UpdateType = Static<typeof updateTypeSchema>;
export type ProgressSignal = Static<typeof progressSignalSchema>;
export type VerificationStatus = Static<typeof verificationStatusSchema>;
export type RejectionReason = Static<typeof rejectionReasonSchema>;
export type NotificationType = Static<typeof notificationTypeSchema>;
