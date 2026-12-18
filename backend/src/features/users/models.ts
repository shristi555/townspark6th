import {
	coReportedIssueListResponseSchema,
	coReportedIssueQuerySchema,
	issueListResponseSchema,
	issueQuerySchema,
	moderationQueueListResponseSchema,
	myUpdateRequestsQuerySchema,
} from "@database/typebox_types/issue_model";
import {
	adminUpdateUserBodySchema,
	adminUserListQuerySchema,
	adminUserListResponseSchema,
	createOfficerJurisdictionBodySchema,
	fullUserProfileSchema,
	officerJurisdictionDetailSchema,
	officerJurisdictionListResponseSchema,
	officerJurisdictionQuerySchema,
	updateOfficerJurisdictionBodySchema,
	updateUserProfileBodySchema,
} from "@database/typebox_types/user_model";
import { deleteResponseSchema, idParamsSchema } from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const userIdParamsSchema = t.Object({
	id: t.String({
		minLength: 1,
		description: "User identifier",
	}),
});

export const UserModels = new Elysia({ name: "user-models" })
	.model("FullUserProfile", fullUserProfileSchema)
	.model("UpdateUserProfileBody", updateUserProfileBodySchema)
	.model("AdminUserListQuery", adminUserListQuerySchema)
	.model("AdminUpdateUserBody", adminUpdateUserBodySchema)
	.model("AdminUserListResponse", adminUserListResponseSchema)
	.model("UserIdParams", userIdParamsSchema)
	.model("UserIssuesQuery", issueQuerySchema)
	.model("UserIssuesListResponse", issueListResponseSchema)
	.model("CoReportedIssueQuery", coReportedIssueQuerySchema)
	.model("CoReportedIssueListResponse", coReportedIssueListResponseSchema)
	.model("MyUpdateRequestsQuery", myUpdateRequestsQuerySchema)
	.model("MyUpdateRequestsListResponse", moderationQueueListResponseSchema)
	.model("OfficerJurisdictionDetail", officerJurisdictionDetailSchema)
	.model("CreateOfficerJurisdictionBody", createOfficerJurisdictionBodySchema)
	.model("UpdateOfficerJurisdictionBody", updateOfficerJurisdictionBodySchema)
	.model("OfficerJurisdictionQuery", officerJurisdictionQuerySchema)
	.model("OfficerJurisdictionListResponse", officerJurisdictionListResponseSchema)
	.model("JurisdictionIdParams", idParamsSchema)
	.model("JurisdictionDeleteResponse", deleteResponseSchema);
