import { getEden } from "@api/client";
import { zDestinationSearchFilter } from "@api/generated/zod.gen";

export const DestinationService = {
	async search(searchFilters: DestinationSearchFilter) {
		const eden = await getEden();

		const result = await eden.destination.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.destination({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.destination.sitemap.get();
		return result;
	},

	async getFeatured() {
		const eden = await getEden();
		const result = await eden.destination.featured.get();
		return result;
	},

	async create(data: DestinationInsert) {
		const eden = await getEden();
		const result = await eden.destination.post(data);

		return result;
	},

	async update(id: string, data: DestinationUpdate) {
		const eden = await getEden();
		const result = await eden
			.destination({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.destination({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.destination.self.get();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden.destination
			.like({
				id,
			})
			.patch();
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.destination["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const destinationSearchFieldOptions = zDestinationSearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const destinationOrderByOptions = zDestinationSearchFilter.shape.orderByField
	.unwrap()
	.unwrap().options;

export { sortDirectionOptions } from "@consts";
