import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { notFound } from "next/navigation";
import { cache } from "react";

import { zIssueCommentSearchField, zIssueCommentSortField } from "@/lib/generated/zod.gen";

export const CommentsService = {
	async search(searchFilters: IssueCommentSearchFilter) {
		const eden = await getEden();

		const result = await eden.comments.get({
			query: searchFilters,
		});

		return result;
	},

	async getById(id: string) {
		const eden = await getEden();
		const result = await eden
			.comments({
				id,
			})
			.get();

		return result;
	},

	async create(data: IssueCommentInsertBody) {
		const eden = await getEden();
		const result = await eden.comments.post(data);

		return result;
	},

	async update(id: string, data: IssueCommentUpdateBody) {
		const eden = await getEden();
		const result = await eden
			.comments({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.comments({
				id,
			})
			.delete();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden
			.comments({
				id,
			})
			.like.patch();
	},
};

export const commentsSearchFieldOptions = zIssueCommentSearchField.unwrap().options;
export const commentsOrderByOptions = zIssueCommentSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export const fetchCommentById = cache(async (id: string) => {
	const { data, error } = await CommentsService.getById(id);
	if (error) {
		console.error("Error When fetching comment by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for comment with id: " + id);
		notFound();
	}

	return data;
});

export const searchComments = cache(async (searchFilters: IssueCommentSearchFilter) => {
	const { data, error } = await CommentsService.search(searchFilters);
	if (error) {
		console.error(
			"Error When searching comments with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched comments with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}
	return data;
});
