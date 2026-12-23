import { getEden } from "@api/client";
import { zIssueCategorySearchField, zIssueCategorySortField } from "@api/generated/zod.gen";
import { emptySearchData } from "@consts";
import { notFound } from "next/navigation";
import { cache } from "react";

export const CategoriesService = {
	// pass empty query and  it returns every thing in the db
	async search(searchFilters: IssueCategorySearchFilter) {
		const eden = await getEden();

		const result = await eden.categories.get({
			query: searchFilters,
		});

		return result;
	},

	async getById(id: string) {
		const eden = await getEden();
		const result = await eden
			.categories({
				id,
			})
			.get();

		return result;
	},

	async create(data: IssueCategoryInsertBody) {
		const eden = await getEden();
		const result = await eden.categories.post(data);

		return result;
	},

	async update(id: string, data: IssueCategoryUpdateBody) {
		const eden = await getEden();
		const result = await eden
			.categories({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.categories({
				id,
			})
			.delete();
		return result;
	},
};

export const categoriesSearchFieldOptions = zIssueCategorySearchField.unwrap().options;
export const categoriesOrderByOptions = zIssueCategorySortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export const fetchCategoriesById = cache(async (id: string) => {
	const { data, error } = await CategoriesService.getById(id);
	if (error) {
		console.error("Error When fetching categories by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for categories with id: " + id);
		notFound();
	}

	return data;
});

export const searchCategories = cache(async (searchFilters: IssueCategorySearchFilter) => {
	const { data, error } = await CategoriesService.search(searchFilters);
	if (error) {
		console.error(
			"Error When searching categories with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched categories with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}
	return data;
});
