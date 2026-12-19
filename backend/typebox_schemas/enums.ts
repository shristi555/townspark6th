/**
 * @abstract the file contains the enums for the app
 * This is the only singe soruce of truth for all enums
 *
 * The typebox models and even db must inherit from them
 */

import Elysia, { t } from "elysia";

export const possibleUserRoles = ["user", "admin"] as const;
export type UserRole = (typeof possibleUserRoles)[number];

export const possibleIssueStatuses = ["pending", "in_progress", "resolved"] as const;
export type IssueStatus = (typeof possibleIssueStatuses)[number];

export const possibleReviewStatuses = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof possibleReviewStatuses)[number];

export const userRoleSchema = t.UnionEnum(possibleUserRoles);
export const issueStatusSchema = t.UnionEnum(possibleIssueStatuses);
export const reviewStatusSchema = t.UnionEnum(possibleReviewStatuses);

const possibleSortDirections = ["ascending", "descending"] as const;
export type SortDirection = (typeof possibleSortDirections)[number];

export const sortDirectionSchema = t.UnionEnum(possibleSortDirections, {
	description: "The direction to sort the results by",
	default: "descending",
	$id: "SortDirection",
	title: "SortDirection",
});

export const enumElysiaModels = new Elysia({
	name: "enum-models",
}).model({
	UserRole: userRoleSchema,
	IssueStatus: issueStatusSchema,
	ReviewStatus: reviewStatusSchema,
	SortDirection: sortDirectionSchema,
});
