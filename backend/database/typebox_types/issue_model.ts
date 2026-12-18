import type { Static } from "elysia";
import { t } from "elysia";
import type { TUnionEnum } from "elysia/type-system/types";

import { sortDirectionSchema } from "../search_filters/search_filter_builder";
import { issueCategorySummarySchema } from "./category_model";
import {
	coReportTypeSchema,
	issueStatusSchema,
	progressSignalSchema,
	rejectionReasonSchema,
	updateTypeSchema,
	verificationStatusSchema,
} from "./enums";
import {
	latitudeField,
	longitudeField,
	municipalitySummarySchema,
	wardSummarySchema,
} from "./location_model";
import { authorSchema } from "./user_model";
import { paginationProperties, paginationRequestProperties, uuid } from "./utility_types";

const MAX_ATTACHMENT_SIZE_BYTES = 10_485_760;

export const issuePhotoFileField = t.File({
	maxSize: "10m",
	type: ["image/jpeg", "image/png", "image/gif", "image/webp"],
	description: "Single issue or proof image file (max 10MB)",
});

export const issuePhotoFilesField = t.Files({
	maxSize: "10m",
	type: ["image/jpeg", "image/png", "image/gif", "image/webp"],
	description: "Uploaded issue or verification proof images (max 10MB each)",
});

const issueTitleField = t.String({
	minLength: 5,
	maxLength: 160,
	description: "Concise civic issue title",
	examples: ["Broken drinking water main leaking on Kupondole Road"],
});

const issueDescriptionField = t.String({
	minLength: 10,
	maxLength: 1000,
	description: "Detailed description of the issue (UI enforces 500 chars; DB allows up to 1000)",
	examples: [
		"Main water pipe near Kandevatasthan bus stop has been leaking heavily since morning, flooding the footpath.",
	],
});

const streetAddressField = t.String({
	maxLength: 255,
	description: "Street or locality address of the issue",
	examples: ["Kupondole Road, Ward 10, Lalitpur"],
});

const landmarkField = t.String({
	maxLength: 255,
	description: "Nearby recognizable landmark to help municipal crews locate the issue",
	examples: ["Near Kandevatasthan Bus Stop"],
});

const distanceMeters500mField = t.Number({
	minimum: 0,
	maximum: 500,
	description: "Distance in meters from the original issue pin (0–500m for 500m co-reports)",
	examples: [140.5],
});

const multipartLatitudeField = t.Numeric({
	minimum: -90,
	maximum: 90,
	description: "WGS 84 latitude in decimal degrees (-90 to 90)",
	examples: [27.6766],
});

const multipartLongitudeField = t.Numeric({
	minimum: -180,
	maximum: 180,
	description: "WGS 84 longitude in decimal degrees (-180 to 180)",
	examples: [85.3142],
});

const multipartDistance500mField = t.Numeric({
	minimum: 0,
	maximum: 500,
	description: "Distance in meters from the original issue pin (0–500m for 500m co-reports)",
	examples: [140.5],
});

const multipartNonNegIntField = (description: string, defaultValue?: number) =>
	t.Numeric({
		minimum: 0,
		...(defaultValue !== undefined ? { default: defaultValue } : {}),
		description,
	});

const multipartBooleanField = (description: string, defaultValue = true) =>
	t.BooleanString({
		default: defaultValue,
		description,
	});

const ticketCodeField = t.String({
	maxLength: 20,
	description: "Human-readable sequential ticket code",
	examples: ["TS-1084"],
});

export const issueSortFields = [
	"newest",
	"nearest",
	"most_supported",
	"most_likes",
	"most_co_reporters",
	"most_update_requests",
	"recently_resolved",
] as const;

export const issueSortFieldSchema: TUnionEnum<typeof issueSortFields> = t.UnionEnum(
	issueSortFields,
	{
		default: "newest",
		description:
			"Sort criterion for the locality feed, map explorer, and admin command dashboard",
		examples: ["newest", "nearest", "most_supported"],
	},
);

export const moderationDecisions = ["approved", "rejected"] as const;

export const moderationDecisionSchema: TUnionEnum<typeof moderationDecisions> = t.UnionEnum(
	moderationDecisions,
	{
		description: "Admin or officer moderation outcome for a pending community update request",
		examples: ["approved", "rejected"],
	},
);

export const issueDraftPublishStatuses = ["draft", "pending"] as const;

export const issueDraftPublishStatusSchema: TUnionEnum<typeof issueDraftPublishStatuses> = (() => {
	const schema = t.UnionEnum(issueDraftPublishStatuses, {
		description: "Allowed reporter-controlled status when saving or publishing a draft issue",
		examples: ["draft", "pending"],
	});
	delete (schema as Record<string, unknown>).default;
	return schema;
})();

export const moderationSortFields = [
	"community_impact",
	"oldest_pending",
	"newest",
	"most_co_reporters",
	"most_update_requests",
] as const;

export const moderationSortFieldSchema: TUnionEnum<typeof moderationSortFields> = t.UnionEnum(
	moderationSortFields,
	{
		default: "community_impact",
		description: "Sort criterion for the admin update verification queue",
		examples: ["community_impact", "oldest_pending"],
	},
);

// ---------------------------------------------------------------------------
// Issue Attachments
// ---------------------------------------------------------------------------

export const issueAttachmentSchema = t.Object(
	{
		id: uuid("Unique identifier of the attachment"),
		issueId: uuid("Parent civic issue identifier"),
		coReportId: t.Nullable(
			uuid("Co-report confirmation ID if uploaded during 500m duplicate verification"),
		),
		issueUpdateId: t.Nullable(
			uuid("Issue update ID if uploaded as progress or verification proof"),
		),
		uploaderId: t.String({
			description: "User identifier of the citizen or officer who uploaded the file",
		}),
		storageKey: t.String({
			minLength: 1,
			description: "Unique object-storage key in S3/Garage",
			examples: ["issues/abc123def456.webp"],
		}),
		fileUrl: t.String({
			minLength: 1,
			description: "CDN or media route URL for rendering the image",
			examples: ["/media/public/issues/abc123def456.webp"],
		}),
		originalFilename: t.String({
			minLength: 1,
			maxLength: 255,
			description: "Original filename uploaded by the user",
			examples: ["jawalakhel-check.jpg"],
		}),
		mimeType: t.String({
			minLength: 1,
			maxLength: 100,
			description: "MIME type of the stored attachment",
			examples: ["image/webp", "image/jpeg"],
		}),
		fileSizeBytes: t.Integer({
			minimum: 1,
			maximum: MAX_ATTACHMENT_SIZE_BYTES,
			description: "File size in bytes (max 10MB / 10,485,760 bytes)",
			examples: [482190],
		}),
		isPrimary: t.Boolean({
			default: false,
			description: "Whether this photo is the primary cover image on feed cards",
		}),
		displayOrder: t.Integer({
			minimum: 0,
			default: 0,
			description: "Sort order within the issue gallery",
		}),
		capturedAt: t.Nullable(
			t.Date({
				description: "Optional EXIF or user-reported photo capture timestamp (UTC)",
			}),
		),
		createdAt: t.Date(),
	},
	{
		description:
			"Photo or proof attachment belonging to an issue, co-report, or progress update",
	},
);

export const createIssueAttachmentRecordSchema = t.Object(
	{
		issueId: uuid("Parent civic issue identifier"),
		coReportId: t.Optional(t.Nullable(uuid("Optional co-report record identifier"))),
		issueUpdateId: t.Optional(t.Nullable(uuid("Optional issue update record identifier"))),
		storageKey: t.String({ minLength: 1 }),
		fileUrl: t.String({ minLength: 1 }),
		originalFilename: t.String({ minLength: 1, maxLength: 255 }),
		mimeType: t.String({ minLength: 1, maxLength: 100 }),
		fileSizeBytes: t.Integer({ minimum: 1, maximum: MAX_ATTACHMENT_SIZE_BYTES }),
		isPrimary: t.Optional(t.Boolean({ default: false })),
		displayOrder: t.Optional(t.Integer({ minimum: 0, default: 0 })),
		capturedAt: t.Optional(t.Nullable(t.Date())),
	},
	{ description: "Internal attachment metadata payload persisted after object storage upload" },
);

// ---------------------------------------------------------------------------
// Issue Co-Reporters (500m Duplicate Confirmation & Followers)
// ---------------------------------------------------------------------------

export const issueCoReporterSchema = t.Object(
	{
		id: uuid("Unique identifier of the co-report or follow record"),
		issueId: uuid("Confirmed or followed issue identifier"),
		userId: t.String({ description: "Citizen user identifier" }),
		relationType: coReportTypeSchema,
		pinLatitude: t.Nullable(latitudeField),
		pinLongitude: t.Nullable(longitudeField),
		distanceMeters: t.Nullable(distanceMeters500mField),
		note: t.Nullable(
			t.String({
				maxLength: 500,
				description: "Optional observation submitted by the co-reporter",
				examples: ["Confirmed still leaking heavily this afternoon near the bus stop."],
			}),
		),
		notificationsEnabled: t.Boolean({
			default: true,
			description: "Whether status-change notifications are enabled for this citizen",
		}),
		createdAt: t.Date(),
	},
	{ description: "Record of a citizen confirming an existing issue within 500m or following it" },
);

export const issueCoReporterItemSchema = t.Object(
	{
		...issueCoReporterSchema.properties,
		user: authorSchema,
		attachments: t.Array(issueAttachmentSchema, {
			description: "Optional photo proofs uploaded alongside the 500m confirmation",
		}),
	},
	{ description: "Co-reporter record enriched with citizen author info and proof attachments" },
);

export const confirmCoReportBodySchema = t.Object(
	{
		relationType: t.Optional(coReportTypeSchema),
		pinLatitude: t.Optional(multipartLatitudeField),
		pinLongitude: t.Optional(multipartLongitudeField),
		distanceMeters: t.Optional(multipartDistance500mField),
		note: t.Optional(
			t.String({
				maxLength: 500,
				description: "Optional observation carried over from Step 1",
			}),
		),
		notificationsEnabled: t.Optional(
			multipartBooleanField("Subscribe to status change alerts for this issue", true),
		),
		photos: t.Optional(issuePhotoFilesField),
		capturedAt: t.Optional(
			t.Date({
				description: "Optional capture timestamp for uploaded proof photos",
			}),
		),
	},
	{ description: "Multipart request body to confirm a 500m duplicate match or follow an issue" },
);

export const updateCoReportSubscriptionBodySchema = t.Object(
	{
		notificationsEnabled: t.Boolean({
			description: "Toggle status-change notifications for a co-reported or followed issue",
		}),
	},
	{ description: "Request body for updating issue notification preference" },
);

export const coReportedIssueQuerySchema = t.Object(
	{
		relationType: t.Optional(coReportTypeSchema),
		status: t.Optional(issueStatusSchema),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing a user's co-reported or followed issues" },
);

export const issueCoReporterListResponseSchema = t.Object(
	{
		data: t.Array(issueCoReporterItemSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of co-reporters for an issue" },
);

// ---------------------------------------------------------------------------
// Issue Updates (Unified Progress Timeline & Admin Moderation Queue)
// ---------------------------------------------------------------------------

export const issueUpdateSchema = t.Object(
	{
		id: uuid("Unique identifier of the issue update entry"),
		issueId: uuid("Parent civic issue identifier"),
		authorId: t.String({
			description: "User identifier of the citizen or officer who authored the update",
		}),
		updateType: updateTypeSchema,
		previousStatus: t.Nullable(issueStatusSchema),
		proposedStatus: t.Nullable(issueStatusSchema),
		progressSignal: t.Nullable(progressSignalSchema),
		note: t.Nullable(
			t.String({
				description: "Reporter progress note, citizen observation, or officer remarks",
				examples: [
					"Excavation crew arrived on site and replaced the damaged pipe section.",
				],
			}),
		),
		actingDepartment: t.Nullable(
			t.String({
				maxLength: 160,
				description: "Municipal desk or department label acting on the issue",
				examples: ["Ward 4 Infrastructure Desk"],
			}),
		),
		verificationStatus: verificationStatusSchema,
		reviewedById: t.Nullable(
			t.String({ description: "Officer or admin user identifier who reviewed this request" }),
		),
		reviewedAt: t.Nullable(
			t.Date({ description: "Timestamp when the update request was approved or rejected" }),
		),
		rejectionReason: t.Nullable(rejectionReasonSchema),
		municipalNote: t.Nullable(
			t.String({
				description:
					"Official municipal note displayed on the public timeline or rejection feedback",
				examples: ["Resubmit clearer daylight photo showing the repaired valve."],
			}),
		),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Unified timeline transition and moderation queue entry for a civic issue" },
);

export const issueUpdateTimelineItemSchema = t.Object(
	{
		...issueUpdateSchema.properties,
		author: authorSchema,
		reviewedBy: t.Nullable(authorSchema),
		attachments: t.Array(issueAttachmentSchema, {
			description: "Photo proofs attached to this progress update or verification request",
		}),
	},
	{ description: "Chronological timeline item enriched with author, reviewer, and photo proofs" },
);

export const createIssueUpdateBodySchema = t.Object(
	{
		proposedStatus: t.Optional(issueStatusSchema),
		progressSignal: progressSignalSchema,
		note: t.Optional(
			t.String({
				maxLength: 2000,
				description: "Observation or progress details accompanying the update",
			}),
		),
		photos: t.Optional(issuePhotoFilesField),
		capturedAt: t.Optional(
			t.Date({
				description: "Optional capture timestamp for uploaded proof photos",
			}),
		),
	},
	{
		description:
			"Multipart request body for original reporter progress updates or community verification requests",
	},
);

export const officerStatusOverrideBodySchema = t.Object(
	{
		proposedStatus: issueStatusSchema,
		actingDepartment: t.Optional(
			t.String({
				maxLength: 160,
				description: "Municipal desk or department applying the status change",
				examples: ["Ward 4 Infrastructure Desk"],
			}),
		),
		municipalNote: t.Optional(
			t.String({
				maxLength: 2000,
				description: "Official public note explaining the status transition",
			}),
		),
		note: t.Optional(
			t.String({
				maxLength: 2000,
				description: "Additional officer remarks",
			}),
		),
		photos: t.Optional(issuePhotoFilesField),
	},
	{
		description:
			"Multipart request body for municipal officer or admin direct status override (no photo proof required)",
	},
);

export const reviewIssueUpdateBodySchema = t.Object(
	{
		decision: moderationDecisionSchema,
		appliedStatus: t.Optional(issueStatusSchema),
		rejectionReason: t.Optional(rejectionReasonSchema),
		actingDepartment: t.Optional(
			t.String({
				maxLength: 160,
				description: "Municipal desk label credited on the timeline",
				examples: ["Ward 4 Infrastructure Desk"],
			}),
		),
		municipalNote: t.Optional(
			t.String({
				maxLength: 2000,
				description: "Official note shown on the timeline or sent as rejection feedback",
			}),
		),
	},
	{ description: "Request body for approving or rejecting a pending community update request" },
);

export const moderationQueueQuerySchema = t.Object(
	{
		verificationStatus: t.Optional(verificationStatusSchema),
		municipalityId: t.Optional(uuid("Filter moderation queue by municipality")),
		wardId: t.Optional(uuid("Filter moderation queue by ward")),
		categoryId: t.Optional(uuid("Filter moderation queue by issue category")),
		issueId: t.Optional(uuid("Filter updates for a specific issue")),
		authorId: t.Optional(
			t.String({ description: "Filter updates submitted by a specific user" }),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 160,
				description: "Search by ticket code, issue title, or requester name",
				examples: ["TS-1084"],
			}),
		),
		sortBy: t.Optional(moderationSortFieldSchema),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for the Admin Update Verification & Moderation queue" },
);

export const issueUpdateListResponseSchema = t.Object(
	{
		data: t.Array(issueUpdateTimelineItemSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of issue timeline updates" },
);

// ---------------------------------------------------------------------------
// Core Issues
// ---------------------------------------------------------------------------

export const issueSchema = t.Object(
	{
		id: uuid("Unique identifier of the civic issue"),
		ticketNumber: t.Integer({
			minimum: 1,
			description: "Sequential numeric ticket identifier",
			examples: [1084],
		}),
		ticketCode: ticketCodeField,
		reporterId: t.String({ description: "User identifier of the original citizen reporter" }),
		categoryId: uuid("Civic issue category identifier"),
		municipalityId: uuid("Municipality identifier where the issue is located"),
		wardId: t.Nullable(uuid("Ward identifier (nullable only while status is draft)")),
		title: issueTitleField,
		description: issueDescriptionField,
		status: issueStatusSchema,
		latitude: t.Nullable(latitudeField),
		longitude: t.Nullable(longitudeField),
		streetAddress: t.Nullable(streetAddressField),
		landmark: t.Nullable(landmarkField),
		coReportersCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Additional 500m co-reporters (total citizens = 1 + coReportersCount)",
			examples: [12],
		}),
		pendingRequestsCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Active unreviewed community update requests awaiting moderation",
			examples: [2],
		}),
		likesCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Cached citizen upvote count",
			examples: [46],
		}),
		commentsCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Cached active comment count",
			examples: [8],
		}),
		photosCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Cached attachment count",
			examples: [3],
		}),
		publishedAt: t.Nullable(
			t.Date({ description: "Timestamp when the issue moved out of draft into pending" }),
		),
		acknowledgedAt: t.Nullable(
			t.Date({ description: "Milestone timestamp for the Acknowledged stepper stage" }),
		),
		inProgressAt: t.Nullable(
			t.Date({ description: "Milestone timestamp for the In Progress stepper stage" }),
		),
		resolvedAt: t.Nullable(
			t.Date({ description: "Milestone timestamp for the Resolved stepper stage" }),
		),
		closedAt: t.Nullable(
			t.Date({ description: "Timestamp if rejected or closed by a municipal officer" }),
		),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Core civic issue record" },
);

export const issueSummaryForModerationSchema = t.Object(
	{
		id: uuid("Unique identifier of the civic issue"),
		ticketCode: ticketCodeField,
		title: issueTitleField,
		status: issueStatusSchema,
		municipalityId: uuid("Municipality identifier"),
		wardId: t.Nullable(uuid("Ward identifier")),
		categoryId: uuid("Category identifier"),
		coReportersCount: t.Integer({ minimum: 0 }),
		pendingRequestsCount: t.Integer({ minimum: 0 }),
		likesCount: t.Integer({ minimum: 0 }),
		commentsCount: t.Integer({ minimum: 0 }),
	},
	{ description: "Compact issue snapshot embedded inside admin moderation queue items" },
);

export const moderationQueueItemSchema = t.Object(
	{
		...issueUpdateTimelineItemSchema.properties,
		issue: issueSummaryForModerationSchema,
	},
	{
		description:
			"Moderation queue entry pairing a community update request with issue impact telemetry",
	},
);

export const moderationQueueListResponseSchema = t.Object(
	{
		data: t.Array(moderationQueueItemSchema),
		...paginationProperties,
	},
	{ description: "Paginated admin update verification and moderation queue response" },
);

export const issueViewerContextSchema = t.Object(
	{
		isReporter: t.Boolean({
			description: "Whether the current authenticated user is the original reporter",
		}),
		isLiked: t.Boolean({
			description: "Whether the current authenticated user has liked this issue",
		}),
		isCoReporter: t.Boolean({
			description:
				"Whether the current authenticated user has co-reported or followed this issue",
		}),
		coReportRelationType: t.Nullable(coReportTypeSchema),
	},
	{ description: "Viewer-specific relationship flags for the authenticated user" },
);

export const issueCardSchema = t.Object(
	{
		...issueSchema.properties,
		reporter: authorSchema,
		category: issueCategorySummarySchema,
		municipality: municipalitySummarySchema,
		ward: t.Nullable(wardSummarySchema),
		primaryPhoto: t.Nullable(issueAttachmentSchema),
		distanceMeters: t.Optional(
			t.Nullable(
				t.Number({
					minimum: 0,
					description:
						"Computed distance in meters from the viewer's coordinates when queried spatially",
					examples: [245.4],
				}),
			),
		),
		viewer: t.Optional(issueViewerContextSchema),
	},
	{ description: "Enriched civic issue card for locality feeds, map explorer, and dashboards" },
);

export const issueDetailSchema = t.Object(
	{
		...issueSchema.properties,
		reporter: authorSchema,
		category: issueCategorySummarySchema,
		municipality: municipalitySummarySchema,
		ward: t.Nullable(wardSummarySchema),
		attachments: t.Array(issueAttachmentSchema, {
			description: "All issue photos ordered with primary photo first",
		}),
		timeline: t.Array(issueUpdateTimelineItemSchema, {
			description: "Chronological Progress & Verification Timeline entries",
		}),
		recentCoReporters: t.Optional(
			t.Array(issueCoReporterItemSchema, {
				description: "Recent 500m co-reporters confirming this issue",
			}),
		),
		viewer: t.Optional(issueViewerContextSchema),
	},
	{ description: "Full civic issue detail response powering the Issue Detail & Timeline screen" },
);

export const createIssueBodySchema = t.Object(
	{
		categoryId: uuid("Civic issue category identifier"),
		municipalityId: uuid("Municipality identifier"),
		wardId: uuid("Ward identifier (required for published issues)"),
		title: issueTitleField,
		description: issueDescriptionField,
		latitude: multipartLatitudeField,
		longitude: multipartLongitudeField,
		streetAddress: t.Optional(streetAddressField),
		landmark: t.Optional(landmarkField),
		photos: t.Optional(issuePhotoFilesField),
		primaryPhotoIndex: t.Optional(
			multipartNonNegIntField("Zero-based index in photos indicating the primary cover photo", 0),
		),
		capturedAt: t.Optional(
			t.Date({
				description: "Optional capture timestamp for uploaded photos",
			}),
		),
	},
	{
		description:
			"Multipart request body to publish a new civic issue (status defaults to pending; requires ward and coordinates)",
	},
);

export const saveIssueDraftBodySchema = t.Object(
	{
		categoryId: uuid("Civic issue category identifier"),
		municipalityId: uuid("Municipality identifier"),
		wardId: t.Optional(t.Nullable(uuid("Optional ward identifier while saved as draft"))),
		title: t.String({
			minLength: 1,
			maxLength: 160,
			description: "Draft issue title",
			examples: ["Broken streetlight near Pulchowk"],
		}),
		description: t.String({
			minLength: 1,
			maxLength: 1000,
			description: "Draft issue description",
		}),
		latitude: t.Optional(t.Nullable(multipartLatitudeField)),
		longitude: t.Optional(t.Nullable(multipartLongitudeField)),
		streetAddress: t.Optional(t.Nullable(streetAddressField)),
		landmark: t.Optional(t.Nullable(landmarkField)),
		photos: t.Optional(issuePhotoFilesField),
		primaryPhotoIndex: t.Optional(
			multipartNonNegIntField("Zero-based index in photos indicating the primary cover photo", 0),
		),
		capturedAt: t.Optional(t.Date()),
	},
	{ description: "Multipart request body to save an incomplete civic issue as a draft" },
);

export const updateIssueBodySchema = t.Object(
	{
		categoryId: t.Optional(uuid("Updated civic issue category identifier")),
		municipalityId: t.Optional(uuid("Updated municipality identifier")),
		wardId: t.Optional(t.Nullable(uuid("Updated ward identifier"))),
		title: t.Optional(issueTitleField),
		description: t.Optional(issueDescriptionField),
		status: t.Optional(issueDraftPublishStatusSchema),
		latitude: t.Optional(t.Nullable(multipartLatitudeField)),
		longitude: t.Optional(t.Nullable(multipartLongitudeField)),
		streetAddress: t.Optional(t.Nullable(streetAddressField)),
		landmark: t.Optional(t.Nullable(landmarkField)),
		addPhotos: t.Optional(issuePhotoFilesField),
		removeAttachmentIds: t.Optional(
			t.Array(uuid("Attachment ID to remove"), {
				description: "Existing attachment IDs to delete from the issue",
			}),
		),
		primaryAttachmentId: t.Optional(
			uuid("Existing attachment ID to promote as the primary cover photo"),
		),
		primaryPhotoIndex: t.Optional(
			multipartNonNegIntField("Zero-based index in addPhotos to mark as the primary cover photo"),
		),
	},
	{ description: "Multipart request body to edit an issue or publish an existing draft" },
);

export const nearbyDuplicateQuerySchema = t.Object(
	{
		categoryId: uuid("Category of the issue being reported"),
		latitude: latitudeField,
		longitude: longitudeField,
		radiusMeters: t.Optional(
			t.Number({
				minimum: 1,
				maximum: 500,
				default: 500,
				description: "Search radius in meters for active duplicate detection (max 500m)",
			}),
		),
		limit: t.Optional(
			t.Integer({
				minimum: 1,
				maximum: 20,
				default: 10,
				description: "Maximum number of nearby active issues to return",
			}),
		),
	},
	{ description: "Query parameters for Step 2 active 500m duplicate verification" },
);

export const nearbyDuplicateMatchSchema = t.Object(
	{
		...issueCardSchema.properties,
		distanceMeters: distanceMeters500mField,
	},
	{ description: "Active nearby issue candidate returned during 500m duplicate verification" },
);

export const nearbyDuplicateListResponseSchema = t.Object(
	{
		matches: t.Array(nearbyDuplicateMatchSchema, {
			description: "Nearby active issues ordered by nearest distance first",
		}),
	},
	{ description: "Response payload for 500m duplicate lookup" },
);

export const issueQuerySchema = t.Object(
	{
		municipalityId: t.Optional(uuid("Filter issues by municipality")),
		wardId: t.Optional(uuid("Filter issues by ward")),
		categoryId: t.Optional(uuid("Filter issues by category")),
		status: t.Optional(issueStatusSchema),
		statuses: t.Optional(
			t.Union([
				t.Array(issueStatusSchema, {
					description: "Filter issues matching any of the given lifecycle statuses",
				}),
				issueStatusSchema,
			]),
		),
		reporterId: t.Optional(
			t.String({ description: "Filter issues reported by a specific user ID" }),
		),
		reporterName: t.Optional(
			t.String({
				maxLength: 120,
				description: "Filter issues by citizen reporter display name",
				examples: ["Aarav"],
			}),
		),
		pendingVerificationOnly: t.Optional(
			t.Boolean({
				default: false,
				description: "When true, return only issues with pending_requests_count > 0",
			}),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 200,
				description:
					"Full-text search across ticket code, title, description, address, and landmark",
				examples: ["TS-1084", "Kupondole"],
			}),
		),
		latitude: t.Optional(latitudeField),
		longitude: t.Optional(longitudeField),
		radiusMeters: t.Optional(
			t.Number({
				minimum: 50,
				maximum: 50_000,
				description:
					"Optional spatial radius filter in meters around (latitude, longitude)",
				examples: [1500],
			}),
		),
		minLat: t.Optional(latitudeField),
		maxLat: t.Optional(latitudeField),
		minLng: t.Optional(longitudeField),
		maxLng: t.Optional(longitudeField),
		sortBy: t.Optional(issueSortFieldSchema),
		sortDirection: t.Optional(sortDirectionSchema),
		...paginationRequestProperties,
	},
	{
		description:
			"Query parameters for Public Locality Feed, Interactive Map Explorer, My Reports, and Admin Command Dashboard",
	},
);

export const issueListResponseSchema = t.Object(
	{
		data: t.Array(issueCardSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of civic issue cards" },
);

export const coReportedIssueItemSchema = t.Object(
	{
		coReport: issueCoReporterSchema,
		issue: issueCardSchema,
	},
	{
		description:
			"Co-reported or followed civic issue item for the citizen's My Reports & Requests dashboard",
	},
);

export const coReportedIssueListResponseSchema = t.Object(
	{
		data: t.Array(coReportedIssueItemSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of issues co-reported or followed by the authenticated user" },
);

export const myUpdateRequestsQuerySchema = t.Object(
	{
		verificationStatus: t.Optional(verificationStatusSchema),
		...paginationRequestProperties,
	},
	{
		description:
			"Query parameters for listing progress updates and moderation requests submitted by the authenticated user",
	},
);

export const commandTelemetryQuerySchema = t.Object(
	{
		municipalityId: t.Optional(uuid("Scope telemetry counters to a specific municipality")),
		wardId: t.Optional(uuid("Scope telemetry counters to a specific ward")),
		categoryId: t.Optional(uuid("Scope telemetry counters to a specific issue category")),
	},
	{ description: "Query parameters for Admin & Officer Command Dashboard telemetry counters" },
);

export const commandTelemetryResponseSchema = t.Object(
	{
		totalActiveIssues: t.Integer({
			minimum: 0,
			description: "Total issues currently in pending, acknowledged, or in_progress status",
		}),
		byStatus: t.Object({
			pending: t.Integer({ minimum: 0 }),
			acknowledged: t.Integer({ minimum: 0 }),
			in_progress: t.Integer({ minimum: 0 }),
			resolved: t.Integer({ minimum: 0 }),
			rejected: t.Integer({ minimum: 0 }),
		}),
		awaitingVerificationCount: t.Integer({
			minimum: 0,
			description: "Total pending community update requests awaiting officer review in scope",
		}),
		issuesWithPendingRequestsCount: t.Integer({
			minimum: 0,
			description: "Count of active issues with at least one unreviewed update request",
		}),
		resolvedThisMonthCount: t.Integer({
			minimum: 0,
			description: "Count of issues resolved during the current UTC calendar month",
		}),
		totalCitizensInvolved: t.Integer({
			minimum: 0,
			description:
				"Sum of (1 + co_reporters_count) across published non-rejected issues in scope",
		}),
	},
	{ description: "Aggregated telemetry counters for the Admin & Officer Command Dashboard" },
);

export type IssueSortField = Static<typeof issueSortFieldSchema>;
export type ModerationDecision = Static<typeof moderationDecisionSchema>;
export type IssueDraftPublishStatus = Static<typeof issueDraftPublishStatusSchema>;
export type ModerationSortField = Static<typeof moderationSortFieldSchema>;

export type IssueAttachment = Static<typeof issueAttachmentSchema>;
export type CreateIssueAttachmentRecord = Static<typeof createIssueAttachmentRecordSchema>;

export type IssueCoReporter = Static<typeof issueCoReporterSchema>;
export type IssueCoReporterItem = Static<typeof issueCoReporterItemSchema>;
export type ConfirmCoReportBody = Static<typeof confirmCoReportBodySchema>;
export type UpdateCoReportSubscriptionBody = Static<typeof updateCoReportSubscriptionBodySchema>;
export type CoReportedIssueQuery = Static<typeof coReportedIssueQuerySchema>;
export type IssueCoReporterListResponse = Static<typeof issueCoReporterListResponseSchema>;

export type IssueUpdate = Static<typeof issueUpdateSchema>;
export type IssueUpdateTimelineItem = Static<typeof issueUpdateTimelineItemSchema>;
export type CreateIssueUpdateBody = Static<typeof createIssueUpdateBodySchema>;
export type OfficerStatusOverrideBody = Static<typeof officerStatusOverrideBodySchema>;
export type ReviewIssueUpdateBody = Static<typeof reviewIssueUpdateBodySchema>;
export type ModerationQueueQuery = Static<typeof moderationQueueQuerySchema>;
export type IssueUpdateListResponse = Static<typeof issueUpdateListResponseSchema>;

export type Issue = Static<typeof issueSchema>;
export type IssueSummaryForModeration = Static<typeof issueSummaryForModerationSchema>;
export type ModerationQueueItem = Static<typeof moderationQueueItemSchema>;
export type ModerationQueueListResponse = Static<typeof moderationQueueListResponseSchema>;
export type IssueViewerContext = Static<typeof issueViewerContextSchema>;
export type IssueCard = Static<typeof issueCardSchema>;
export type IssueDetail = Static<typeof issueDetailSchema>;
export type CreateIssueBody = Static<typeof createIssueBodySchema>;
export type SaveIssueDraftBody = Static<typeof saveIssueDraftBodySchema>;
export type UpdateIssueBody = Static<typeof updateIssueBodySchema>;
export type NearbyDuplicateQuery = Static<typeof nearbyDuplicateQuerySchema>;
export type NearbyDuplicateMatch = Static<typeof nearbyDuplicateMatchSchema>;
export type NearbyDuplicateListResponse = Static<typeof nearbyDuplicateListResponseSchema>;
export type IssueQuery = Static<typeof issueQuerySchema>;
export type IssueListResponse = Static<typeof issueListResponseSchema>;
export type CoReportedIssueItem = Static<typeof coReportedIssueItemSchema>;
export type CoReportedIssueListResponse = Static<typeof coReportedIssueListResponseSchema>;
export type MyUpdateRequestsQuery = Static<typeof myUpdateRequestsQuerySchema>;
export type CommandTelemetryQuery = Static<typeof commandTelemetryQuerySchema>;
export type CommandTelemetryResponse = Static<typeof commandTelemetryResponseSchema>;
