import { getEden } from "@api/client";
import { notFound } from "next/navigation";
import { cache } from "react";

export const IssueProgressService = {
	async getById(id: string) {
		const eden = await getEden();
		const result = await eden.issues
			.progress({
				id,
			})
			.get();

		return result;
	},

	async create(data: IssueProgressInsertBody) {
		const eden = await getEden();
		const result = await eden.issues.progress.post(data);

		return result;
	},

	async approve(progressId: string, data: AdminApproval) {
		const eden = await getEden();
		const result = await eden.issues.progress
			.approve({
				progressId,
			})
			.patch(data);

		return result;
	},

	async approveProgress(progressId: string, reason: string) {
		return await this.approve(progressId, {
			isApproved: true,
			reason,
		});
	},

	async rejectProgress(progressId: string, reason: string) {
		return await this.approve(progressId, {
			isApproved: false,
			reason,
		});
	},
};

export const fetchIssueProgressById = cache(async (id: string) => {
	const { data, error } = await IssueProgressService.getById(id);
	if (error) {
		console.error("Error When fetching issue progress by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for issue progress with id: " + id);
		notFound();
	}

	return data;
});
