import { getEden } from "@api/client";
import { zPhotosSearchFilter } from "@api/generated/zod.gen";

export const PhotosService = {
	async search(searchFilters: PhotosSearchFilter) {
		const eden = await getEden();

		const result = await eden.photos.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.photos({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.photos.sitemap.get();
		return result;
	},

	async create(data: PhotosInsert) {
		const eden = await getEden();
		const result = await eden.photos.post(data);

		return result;
	},

	async update(id: string, data: PhotosUpdate) {
		const eden = await getEden();
		const result = await eden
			.photos({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.photos({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.photos.self.get();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden.photos
			.like({
				id,
			})
			.patch();
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.photos["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const photosSearchFieldOptions = zPhotosSearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const photosOrderByOptions = zPhotosSearchFilter.shape.orderByField
	.unwrap()
	.unwrap().options;

export { sortDirectionOptions } from "@consts";
