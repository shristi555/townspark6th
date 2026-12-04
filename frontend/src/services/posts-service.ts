import { getEden } from "@api/client";
import { zPostsSearchFilter } from "@api/generated/zod.gen";

export const PostsService = {
	async search(searchFilters: PostsSearchFilter) {
		const eden = await getEden();

		const result = await eden.posts.get({
			query: searchFilters,
		});

		return result;
	},

	async getByid(id: string) {
		const eden = await getEden();
		const result = await eden
			.posts({
				id,
			})
			.get();

		return result;
	},

	async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.posts.sitemap.get();
		return result;
	},

	async create(data: PostsInsert) {
		const eden = await getEden();
		const result = await eden.posts.post(data);

		return result;
	},

	async update(id: string, data: PostsUpdate) {
		const eden = await getEden();
		const result = await eden
			.posts({
				id,
			})
			.patch(data);

		return result;
	},

	async delete(id: string) {
		const eden = await getEden();
		const result = await eden
			.posts({
				id,
			})
			.delete();
		return result;
	},

	async selfSelect() {
		const eden = await getEden();
		const result = await eden.posts.self.get();
		return result;
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden.posts
			.like({
				id,
			})
			.patch();
	},

	async adminDelete(id: string, data: AdminDeleteRequest) {
		const eden = await getEden();
		const result = await eden.posts["admin-delete"]({ id }).delete(data);
		return result;
	},
};

export const postsSearchFieldOptions = zPostsSearchFilter.shape.searchField
	.unwrap()
	.unwrap().options;

export const postsOrderByOptions = zPostsSearchFilter.shape.orderByField.unwrap().unwrap().options;

export { sortDirectionOptions } from "@consts";
