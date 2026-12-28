import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zAdminUpdateApprovalQuery, zReviewStatus } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

import { IssueProgressService } from "./issue-progress-service";

export const reviewStatusOptions = zReviewStatus.unwrap().options;

export const AdminService = {
	async getStats() {
		const eden = await getEden();
		const result = await eden.admin.stats.get();

		return result;
	},

	async getUpdateApprovals(query: AdminUpdateApprovalQuery = { page: 1, limit: 20 }) {
		const eden = await getEden();
		const result = await eden.admin["update-approvals"].get({
			query,
		});

		return result;
	},

	async getUpdateApprovalById(id: string) {
		const eden = await getEden();
		const result = await eden.admin["update-approvals"]({
			id,
		}).get();

		return result;
	},

	async approveUpdate(progressId: string, reason: string) {
		return await IssueProgressService.approveProgress(progressId, reason);
	},

	async rejectUpdate(progressId: string, reason: string) {
		return await IssueProgressService.rejectProgress(progressId, reason);
	},

	async updateIssueStatus(id: string, status: IssueStatus) {
		const eden = await getEden();
		const result = await eden.admin
			.issues({
				id,
			})
			.status.patch({ status });

		return result;
	},
};

export async function normalizeAdminUpdateApprovalQuery(
	searchParamsInput: SearchParamsInput,
): Promise<AdminUpdateApprovalQuery> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zAdminUpdateApprovalQuery);
	const page = Math.min(
		1_000_000_000,
		Math.max(1, Number.isFinite(parsed.page) ? Math.trunc(parsed.page) : 1),
	);
	const limit = Math.min(
		100,
		Math.max(
			1,
			Number.isFinite(parsed.limit) && parsed.limit > 0 ? Math.trunc(parsed.limit) : 20,
		),
	);

	return {
		page,
		limit,
		review: parsed.review ?? undefined,
	};
}

export const fetchAdminStats = cache(async () => {
	const { data, error } = await AdminService.getStats();
	if (error) {
		console.error("Error when fetching admin stats:", error);
		notFound();
	}

	if (!data) {
		console.error("No data found for admin stats");
		notFound();
	}

	return data;
});

export const fetchAdminUpdateApprovals = cache(
	async (query: AdminUpdateApprovalQuery = { page: 1, limit: 20 }) => {
		const { data, error } = await AdminService.getUpdateApprovals(query);
		if (error) {
			console.error(
				"Error when fetching admin update approvals with query: " +
					JSON.stringify(query) +
					": ",
				error,
			);
			return emptySearchData;
		}

		if (!data) {
			console.error(
				"No data found for admin update approvals with query: " +
					JSON.stringify(query) +
					": ",
			);
			return emptySearchData;
		}

		return data;
	},
);

export const fetchAdminUpdateApprovalById = cache(
	async (id: string): Promise<AdminUpdateApproval> => {
		const { data, error } = await AdminService.getUpdateApprovalById(id);
		if (error) {
			console.error("Error when fetching admin update approval by id: " + id, error);
			notFound();
		}

		if (!data) {
			console.error("No data found for admin update approval with id: " + id);
			notFound();
		}

		return data;
	},
);
