import { getEden } from "@api/client";
import { zStorySearchFilter } from "@api/generated/zod.gen";

export const StoryService = {
	async search(searchFilters: StorySearchFilter) {
		const eden = await getEden();

		const result = await eden.story.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.story({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.story.sitemap.get();
		return result;
	},

	async create(data: StoryInsert) {
		const eden = await getEden();
		const result = await eden.story.post(data);

		return result;
	},

	async update(id: string, data: StoryUpdate) {
		const eden = await getEden();
		const result = await eden
			.story({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.story({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.story.self.get();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden.story
			.like({
				id,
			})
			.patch();
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.story["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const storySearchFieldOptions = zStorySearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const storyOrderByOptions = zStorySearchFilter.shape.orderByField.unwrap().unwrap().options;

export { sortDirectionOptions } from "@consts";
