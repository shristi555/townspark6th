import Elysia, { t, type Static } from "elysia";

import { authUserSchema } from "@/auth/typebox-types";

import { issueSchema } from "./issue_models";
import { numericValue, Ref } from "./utility_types";

export const userProfileDetailsSchema = t.Object(
	{
		...authUserSchema.properties,
		totalIssueReported: numericValue({
			description: "The total amount of issue reported by the user",
			default: 0,
		}),

		totalIssueSolved: numericValue({
			description:
				"The total amount of issue that were solved, which is reported by this user",
			default: 0,
		}),

		totalIssueInProgress: numericValue({
			description:
				"The total amount of issue that were in progress, which is reported by this user",
			default: 0,
		}),

		// submittedUpdateRequests: numericValue({
		// 	description: "the total number of update request given by the user",
		// }),

		reportedIssues: t.Array(Ref(issueSchema)),
		// updateRequests: t.Array(t.Object({})), // not implemented till now
	},
	{ $id: "UserProfileDetails" },
);

export type UserProfileDetails = Static<typeof userProfileDetailsSchema>;

export const profileElysiaModels = new Elysia({
	name: "profile-models",
}).model({
	UserProfileDetails: userProfileDetailsSchema,
});
