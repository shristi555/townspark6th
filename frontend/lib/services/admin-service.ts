import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zAdminUpdateApprovalQuery } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

import { IssueProgressService } from "./issue-progress-service";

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

	async approveUpdate(progressId: string, reason: string) {
		return await IssueProgressService.approveProgress(progressId, reason);
	},

	async rejectUpdate(progressId: string, reason: string) {
		return await IssueProgressService.rejectProgress(progressId, reason);
	},
};

export async function normalizeAdminUpdateApprovalQuery(
	searchParamsInput: SearchParamsInput,
): Promise<AdminUpdateApprovalQuery> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zAdminUpdateApprovalQuery);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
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
