import { getEden } from "@api/client";
import { zPackageSearchFilter } from "@api/generated/zod.gen";

export const PackageService = {
	async search(searchFilters: PackageSearchFilter) {
		const eden = await getEden();

		const result = await eden.package.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.package({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.package.sitemap.get();
		return result;
	},

	async getFeatured() {
		const eden = await getEden();
		const result = await eden.package.featured.get();
		return result;
	},

	async create(data: PackageInsert) {
		const eden = await getEden();
		const result = await eden.package.post(data);

		return result;
	},

	async update(id: string, data: PackageUpdate) {
		const eden = await getEden();
		const result = await eden
			.package({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.package({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.package.self.get();
		return result;
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.package["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const packageSearchFieldOptions = zPackageSearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const packageOrderByOptions = zPackageSearchFilter.shape.orderByField
	.unwrap()
	.unwrap().options;

export { sortDirectionOptions } from "@consts";
