import { issueLikes, issues, user } from "@database/tables";
import { db } from "@orm/client";
import type { UserProfileDetails } from "@schemas/profile_models";
import { eq, sql } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";
import { BadRequestError, NotFoundError } from "@/error_handler";

import { checkIdExists, qualifiedCol } from "../base_service";

class _ProfileService {
	async getMineDetails(user: AppUser): Promise<UserProfileDetails> {
		user.ensureLoggedIn();
		return await this.getUserDetails(user.id, user);
	}

	async assertUserExists(userId: string, requestingUser?: AppUser) {
		const exists = await checkIdExists(user, userId);
		if (!exists) {
			throw BadRequestError(`The user with id : ${userId}  does not exist`, {
				cause: `User ${userId} not found`,
				user: requestingUser?.errorContext,
			});
		}
	}

	async getUserDetails(userId: string, requestingUser?: AppUser): Promise<UserProfileDetails> {
		await this.assertUserExists(userId, requestingUser);

		const details = await db.query.user.findFirst({
			where: eq(user.id, userId),
			extras: {
				totalIssueReported:
					sql<number>`(select count(*) from ${issues} where ${qualifiedCol(issues.reporterId)} = ${userId} and ${qualifiedCol(issues.isDeleted)} = false)`
						.mapWith(Number)
						.as("totalIssueReported"),

				totalIssueSolved:
					sql<number>`(select count(*) from ${issues} where ${qualifiedCol(issues.reporterId)} = ${userId} and ${qualifiedCol(issues.isDeleted)} = false and ${qualifiedCol(issues.status)} = ${"resolved"})`
						.mapWith(Number)
						.as("totalIssueSolved"),

				totalIssueInProgress:
					sql<number>`(select count(*) from ${issues} where ${qualifiedCol(issues.reporterId)} = ${userId} and ${qualifiedCol(issues.isDeleted)} = false and ${qualifiedCol(issues.status)} = ${"pending"})`
						.mapWith(Number)
						.as("totalIssueInProgress"),
			},
			with: {
				reportedIssues: {
					where: eq(issues.isDeleted, false),
					extras: (fields) => ({
						isLiked:
							sql<boolean>`exists(select 1 from ${issueLikes} where ${qualifiedCol(issueLikes.issueId)} = ${qualifiedCol(fields.id)} and ${qualifiedCol(issueLikes.userId)} = ${userId})`
								.mapWith(Boolean)
								.as("isLiked"),
					}),
					with: {
						category: true,
						reporter: true,
						municipality: true,
					},
				},
			},
		});

		if (!details) {
			throw NotFoundError(`The profile details for user ${userId} not found`, {
				cause: `User ${userId} details not found`,
				user: requestingUser?.errorContext,
			});
		}

		return details;
	}
}

export const ProfileService = new _ProfileService();
