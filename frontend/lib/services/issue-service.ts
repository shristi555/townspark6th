import { getEden } from "@api/client";
import { zIssueSearchField, zIssueSortField } from "@api/generated/zod.gen";
import { emptySearchData } from "@consts";
import { notFound } from "next/navigation";
import { cache } from "react";

export const IssuesService = {
	async search(searchFilters: IssueSearchFilter) {
		const eden = await getEden();

		const result = await eden.issues.get({
			query: searchFilters,
		});

		return result;
	},

	async getById(id: string) {
		const eden = await getEden();
		const result = await eden
			.issues({
				id,
			})
			.get();

		return result;
	},

	async create(data: IssueInsertBody) {
		const eden = await getEden();
		const result = await eden.issues.post(data);

		return result;
	},

	async update(id: string, data: IssueUpdateBody) {
		const eden = await getEden();
		const result = await eden
			.issues({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.issues({
				id,
			})
			.delete();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden
			.issues({
				id,
			})
			.like.patch();
	},
};

export const issuesSearchFieldOptions = zIssueSearchField.unwrap().options;
export const issueOrderByOptions = zIssueSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export const fetchIssueById = cache(async (id: string) => {
	const { data, error } = await IssuesService.getById(id);
	if (error) {
		console.error("Error When fetching issue by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for issue with id: " + id);
		notFound();
	}

	return data;
});

export const searchIssues = cache(async (searchFilters: IssueSearchFilter) => {
	const { data, error } = await IssuesService.search(searchFilters);
	if (error) {
		console.error(
			"Error When searching issues with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched destinations with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}
	return data;
});
