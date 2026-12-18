import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { IssuesService } from "@/features/issues/service";
import {
	adminOnlyProtection,
	officialStaffProtection,
	onlyLoggedProtection,
} from "@/route-macros/auth-macro";

import { UserModels } from "./models";
import { JurisdictionsService, UsersService } from "./service";

const userSelfRoutes = new Elysia({ name: "users-self-routes" })
	.use(globalErrorHandler)
	.use(UserModels)
	.use(onlyLoggedProtection)
	.get(
		"/me",
		async ({ user, status }) => {
			const result = await UsersService.getFullUserProfile(user.id);
			return status(200, result);
		},
		{
			response: { 200: "FullUserProfile" },
			detail: {
				summary: "Get my full civic profile",
				description:
					"Returns the authenticated user's account, civic profile, home locality, and active jurisdictions.",
			},
		},
	)
	.patch(
		"/me/profile",
		async ({ body, user, status }) => {
			const result = await UsersService.updateMyProfile(user.id, body);
			return status(200, result);
		},
		{
			body: "UpdateUserProfileBody",
			response: { 200: "FullUserProfile" },
			detail: {
				summary: "Update my civic profile",
				description: "Updates phone number, home municipality/ward, official title, and theme preference.",
			},
		},
	)
	.get(
		"/me/issues",
		async ({ query, user, status }) => {
			const result = await IssuesService.listIssues(query, user, {
				forceReporterId: user.id,
				includeDrafts: true,
			});
			return status(200, result);
		},
		{
			query: "UserIssuesQuery",
			response: { 200: "UserIssuesListResponse" },
			detail: {
				summary: "List my reported issues (including drafts)",
				description: "Powers the My Reports tab in the My Reports & Requests Dashboard.",
			},
		},
	)
	.get(
		"/me/co-reported",
		async ({ query, user, status }) => {
			const result = await IssuesService.listMyCoReportedIssues(user.id, query);
			return status(200, result);
		},
		{
			query: "CoReportedIssueQuery",
			response: { 200: "CoReportedIssueListResponse" },
			detail: {
				summary: "List my co-reported and followed issues",
				description: "Powers the Co-Reported / Followed tab in the My Reports & Requests Dashboard.",
			},
		},
	)
	.get(
		"/me/update-requests",
		async ({ query, user, status }) => {
			const result = await IssuesService.listMyUpdateRequests(user.id, query);
			return status(200, result);
		},
		{
			query: "MyUpdateRequestsQuery",
			response: { 200: "MyUpdateRequestsListResponse" },
			detail: {
				summary: "List my submitted update requests",
				description: "Powers the Submitted Update Requests tab in the My Reports & Requests Dashboard.",
			},
		},
	);

const userAdminRoutes = new Elysia({ name: "users-admin-routes" })
	.use(globalErrorHandler)
	.use(UserModels)
	.use(adminOnlyProtection)
	.get(
		"/",
		async ({ query, status }) => {
			const result = await UsersService.adminListUsers(query);
			return status(200, result);
		},
		{
			query: "AdminUserListQuery",
			response: { 200: "AdminUserListResponse" },
			detail: {
				summary: "List users (Admin)",
				description: "Returns paginated user accounts and civic profiles for administrative role management.",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, status }) => {
			const result = await UsersService.getFullUserProfile(params.id);
			return status(200, result);
		},
		{
			params: "UserIdParams",
			response: { 200: "FullUserProfile" },
			detail: {
				summary: "Get user profile by ID (Admin)",
				description: "Returns a user's full account, civic profile, and assigned jurisdictions.",
			},
		},
	)
	.patch(
		"/:id/admin",
		async ({ params, body, status }) => {
			const result = await UsersService.adminUpdateUser(params.id, body);
			return status(200, result);
		},
		{
			params: "UserIdParams",
			body: "AdminUpdateUserBody",
			response: { 200: "FullUserProfile" },
			detail: {
				summary: "Update user role, title, or active status (Admin)",
				description: "Promotes/demotes civic roles (citizen, social_worker, municipal_officer, admin) or suspends accounts.",
			},
		},
	);

export const UsersRoutesController = new Elysia({
	name: "users-routes",
	prefix: "/users",
	tags: ["Users & Profiles"],
})
	.use(userSelfRoutes)
	.use(userAdminRoutes);

const jurisdictionStaffRoutes = new Elysia({ name: "jurisdictions-staff-routes" })
	.use(globalErrorHandler)
	.use(UserModels)
	.use(officialStaffProtection)
	.get(
		"/me",
		async ({ user, status }) => {
			const result = await JurisdictionsService.listMyJurisdictions(user.id);
			return status(200, result);
		},
		{
			response: { 200: "OfficerJurisdictionListResponse" },
			detail: {
				summary: "Get my assigned jurisdictions",
				description: "Returns active municipal, ward, and category jurisdictions assigned to the authenticated official.",
			},
		},
	);

const jurisdictionAdminRoutes = new Elysia({ name: "jurisdictions-admin-routes" })
	.use(globalErrorHandler)
	.use(UserModels)
	.use(adminOnlyProtection)
	.get(
		"/",
		async ({ query, status }) => {
			const result = await JurisdictionsService.listJurisdictions(query);
			return status(200, result);
		},
		{
			query: "OfficerJurisdictionQuery",
			response: { 200: "OfficerJurisdictionListResponse" },
			detail: {
				summary: "List officer jurisdictions (Admin)",
				description: "Returns paginated administrative jurisdiction assignments across officers.",
			},
		},
	)
	.post(
		"/",
		async ({ body, user, status }) => {
			const result = await JurisdictionsService.createJurisdiction(body, user);
			return status(201, result);
		},
		{
			body: "CreateOfficerJurisdictionBody",
			response: { 201: "OfficerJurisdictionDetail" },
			detail: {
				summary: "Assign officer jurisdiction (Admin)",
				description: "Assigns a municipal, ward, and/or category scope to a municipal officer, social worker, or admin.",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, body, status }) => {
			const result = await JurisdictionsService.updateJurisdiction(params.id, body);
			return status(200, result);
		},
		{
			params: "JurisdictionIdParams",
			body: "UpdateOfficerJurisdictionBody",
			response: { 200: "OfficerJurisdictionDetail" },
			detail: {
				summary: "Update officer jurisdiction (Admin)",
				description: "Updates ward/category scope, direct override permission, or active state.",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, status }) => {
			const result = await JurisdictionsService.deleteJurisdiction(params.id);
			return status(200, result);
		},
		{
			params: "JurisdictionIdParams",
			response: { 200: "JurisdictionDeleteResponse" },
			detail: {
				summary: "Delete officer jurisdiction (Admin)",
				description: "Permanently removes an officer jurisdiction assignment.",
			},
		},
	);

export const JurisdictionsRoutesController = new Elysia({
	name: "jurisdictions-routes",
	prefix: "/jurisdictions",
	tags: ["Officer Jurisdictions"],
})
	.use(jurisdictionStaffRoutes)
	.use(jurisdictionAdminRoutes);
