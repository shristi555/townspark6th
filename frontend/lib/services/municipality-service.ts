import { getEden } from "@api/client";
import { zMunicipalitySearchField, zMunicipalitySortField } from "@api/generated/zod.gen";
import { emptySearchData } from "@consts";
import { notFound } from "next/navigation";
import { cache } from "react";

export const MunicipalityService = {
	async search(searchFilters: MunicipalitySearchFilter) {
		const eden = await getEden();

		const result = await eden.municipality.get({
			query: searchFilters,
		});

		return result;
	},

	async getById(id: string) {
		const eden = await getEden();
		const result = await eden
			.municipality({
				id,
			})
			.get();

		return result;
	},

	async create(data: MunicipalityInsertBody) {
		const eden = await getEden();
		const result = await eden.municipality.post(data);

		return result;
	},

	async update(id: string, data: MunicipalityUpdateBody) {
		const eden = await getEden();
		const result = await eden
			.municipality({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.municipality({
				id,
			})
			.delete();
		return result;
	},
};

export const municipalitySearchFieldOptions = zMunicipalitySearchField.unwrap().options;
export const municipalityOrderByOptions = zMunicipalitySortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export const fetchMunicipalityById = cache(async (id: string) => {
	const { data, error } = await MunicipalityService.getById(id);
	if (error) {
		console.error("Error When fetching municipality by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for municipality with id: " + id);
		notFound();
	}

	return data;
});

export const searchMunicipalities = cache(async (searchFilters: MunicipalitySearchFilter) => {
	const { data, error } = await MunicipalityService.search(searchFilters);
	if (error) {
		console.error(
			"Error When searching municipalities with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched municipalities with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}
	return data;
});
