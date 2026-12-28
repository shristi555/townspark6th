import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zIssueSearchField, zIssueSearchFilter, zIssueSortField } from "@models";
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

	async searchDeleted(searchFilters: IssueSearchFilter) {
		const eden = await getEden();

		const result = await eden.issues.deleted.get({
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

	async delete(id: string, reason: string) {
		const eden = await getEden();
		const result = await eden
			.issues({
				id,
			})
			.delete({ reason });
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
	const searchParams = await searchParamsInput;
	const parsed = await normalizeSearchFilters(searchParams, zIssueSearchFilter);

	const rawMine = Array.isArray(searchParams.mine) ? searchParams.mine[0] : searchParams.mine;
	const mine =
		parsed.mine ?? (rawMine === "true" ? true : rawMine === "false" ? false : undefined);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		category: parsed.category ?? undefined,
		categoryId: parsed.categoryId ?? undefined,
		status: parsed.status ?? undefined,
		mine,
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

export const fetchDeletedIssues = cache(async (searchFilters: IssueSearchFilter) => {
	const { data, error } = await IssuesService.searchDeleted(searchFilters);
	if (error) {
		console.error(
			"Error when fetching deleted issues with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for deleted issues with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
