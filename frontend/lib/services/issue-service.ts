import { getEden } from "@api/client";
import { zIssueSearchField, zIssueSearchFilter, zIssueSortField } from "@api/generated/zod.gen";
import { emptySearchData } from "@consts";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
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

export async function normalizeIssueSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<IssueSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zIssueSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		category: parsed.category ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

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
			"No data found for searched issues with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}
	return data;
});
