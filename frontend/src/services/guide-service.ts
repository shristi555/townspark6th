import { getEden } from "@api/client";
import { zGuideSearchFilter } from "@api/generated/zod.gen";

export const GuideService = {
	async search(searchFilters: GuideSearchFilter) {
		const eden = await getEden();

		const result = await eden.guide.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.guide({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.guide.sitemap.get();
		return result;
	},

	async create(data: GuideInsert) {
		const eden = await getEden();
		const result = await eden.guide.post(data);

		return result;
	},

	async update(id: string, data: GuideUpdate) {
		const eden = await getEden();
		const result = await eden
			.guide({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.guide({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.guide.self.get();
		return result;
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.guide["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const guideSearchFieldOptions = zGuideSearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const guideOrderByOptions = zGuideSearchFilter.shape.orderByField.unwrap().unwrap().options;

export { sortDirectionOptions } from "@consts";
