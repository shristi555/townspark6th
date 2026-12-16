import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
	"citizen",
	"social_worker",
	"municipal_officer",
	"admin",
]);

export const themePreferenceEnum = pgEnum("theme_preference", ["light", "dark", "system"]);

export const oauthProviderEnum = pgEnum("oauth_provider", ["google"]);

export const issueStatusEnum = pgEnum("issue_status", [
	"draft",
	"pending",
	"acknowledged",
	"in_progress",
	"resolved",
	"rejected",
]);

export const coReportTypeEnum = pgEnum("co_report_type", ["co_reporter_500m", "follower"]);

export const updateTypeEnum = pgEnum("update_type", [
	"initial_report",
	"reporter_progress",
	"community_request",
	"officer_override",
]);

export const progressSignalEnum = pgEnum("progress_signal", [
	"still_active_worsened",
	"work_underway",
	"appears_resolved",
	"ongoing_repair",
	"mark_resolved",
	"escalation",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
	"auto_approved",
	"pending",
	"approved",
	"rejected",
]);

export const rejectionReasonEnum = pgEnum("rejection_reason", [
	"insufficient_photo_proof",
	"issue_still_visible",
	"wrong_location",
	"duplicate_request",
	"other",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
	"issue_acknowledged",
	"issue_status_changed",
	"co_reporter_joined",
	"update_request_submitted",
	"update_request_approved",
	"update_request_rejected",
	"official_comment_posted",
]);
