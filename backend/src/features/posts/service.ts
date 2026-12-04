import { db } from "@database/db";
import { user } from "@database/tables";
import { postLikes, postsTable } from "@database/tables/post_tables";
import {
	type Posts,
	type PostsArray,
	type PostsInsert,
	type PostsSelfSelect,
	type PostsUpdate,
} from "@database/typebox_types/posts_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { BadRequestError, InternalServerError, NotFoundError, UnauthorizedError } from "@error";
import type { SQL } from "drizzle-orm";
import { type AnyColumn, and, eq, exists, ilike } from "drizzle-orm";

import type { AdminUser, AppUser, AuthUser } from "@/auth/user_class";
import { publicImageStorage } from "@/storage";

import { LikeableEntityService } from "../base_service";
import {
	type PostsOrderByMap,
	type PostsSearchFilter,
	type PostsSearchFilterTSchema,
	type PostsSearchQueryMap,
} from "./search_filters";

// Extract the arguments of db.transaction: [transaction: (tx: SQLiteTransaction<...>) => T, config?: ...]
type TransactionCallback = Parameters<(typeof db)["transaction"]>[0];

// Extract the first argument (tx) of that callback
export type Transaction = Parameters<TransactionCallback>[0];

export class _PostService<
	TSelect extends Posts,
	TSelfSelect extends PostsSelfSelect,
	TSelectArray extends PostsArray,
> extends LikeableEntityService<
	PostsInsert,
	PostsUpdate,
	TSelect,
	TSelectArray,
	PostsSearchFilterTSchema,
	PostsSearchFilter,
	TSelfSelect
> {
	override async insertImpl(data: PostsInsert, user: AuthUser): Promise<string> {
		const { images, ...payload } = data;

		if (!images || images.length === 0) {
			throw BadRequestError("At least one image is required to create a post");
		}

		const imageUrls = await publicImageStorage.saveAllFiles(images, user, "user_posts");

		const postId = await db.transaction(async (tx) => {
			const [insertedPost] = await tx
				.insert(postsTable)
				.values({
					...payload,
					images: imageUrls,
					authorId: user.id,
				})
				.returning({ id: postsTable.id });

			if (!insertedPost || !insertedPost.id) {
				throw InternalServerError("Failed to insert post", {
					cause: " No post id returned after insert",
					operation: "insertImpl of PostService",
				});
			}

			return insertedPost.id;
		});

		return postId;
	}
	override async updateImpl(id: string, data: PostsUpdate, user: AuthUser): Promise<void> {
		await db.transaction(async (tx) => {
			const [targetPost] = await tx
				.select({ authorId: postsTable.authorId })
				.from(postsTable)
				.where(eq(postsTable.id, id));

			if (!targetPost) {
				throw NotFoundError("The post you are trying to update does not exist");
			}

			if (!user.isAdmin() && targetPost.authorId !== user.id) {
				throw UnauthorizedError("You are not authorized to update this post");
			}

			if (Object.keys(data).length > 0) {
				await tx.update(postsTable).set(data).where(eq(postsTable.id, id));
			}
		});
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<DeleteResponse> {
		const condition = eq(postsTable.id, id);

		const existing = await db.query.postsTable.findFirst({
			where: condition,
			columns: { id: true, authorId: true },
		});

		if (!existing) {
			throw NotFoundError("The post you are trying to delete does not exist");
		}

		if (!user.isAdmin() && existing.authorId !== user.id) {
			throw UnauthorizedError("You are not authorized to delete this post");
		}

		await db.transaction(async (tx) => {
			const result = await tx.delete(postsTable).where(condition);
			return result;
		});

		return {
			success: true,
			message: "Post deleted successfully",
		};
	}

	override async adminDelete(
		id: string,
		user: AdminUser,
		reason: string,
	): Promise<DeleteResponse> {
		user.ensureAdmin({
			operation: "adminDelete of PostService",
			cause: `User role is ${user.user.role} but accessed adminDelete in PostService`,
			user: user.errorContext,
		});
		const condition = and(eq(postsTable.id, id), eq(postsTable.isDeleted, false));

		const existing = await db.query.postsTable.findFirst({
			where: condition,
			columns: { id: true, authorId: true },
		});

		if (!existing) {
			throw NotFoundError("The post you are trying to delete does not exist");
		}

		await db.transaction(async (tx) => {
			await tx
				.update(postsTable)
				.set({ isDeleted: true, deleteReason: reason })
				.where(condition);
		});

		return {
			success: true,
			message: "Post deleted successfully",
		};
	}

	override async selectByIdImpl(id: string, user: AppUser): Promise<TSelect | undefined> {
		const _conditions = this.getConditions([eq(postsTable.id, id)]);
		const post = await db.query.postsTable.findFirst({
			where: and(..._conditions),
			columns: {
				deleteReason: false,
				isDeleted: false,
				authorId: false,
			},
			extras: this.getExtraQueryFields(user),
			with: {
				author: true,
			},
		});

		return post as TSelect | undefined;
	}
	override async selectAll(filters: PostsSearchFilter, user: AppUser): Promise<TSelectArray> {
		const builtFilters = this.buildFilters(filters);

		const [res, total] = await Promise.all([
			db.query.postsTable.findMany({
				...builtFilters,
				columns: {
					deleteReason: false,
					isDeleted: false,
					authorId: false,
				},
				extras: this.getExtraQueryFields(user),
				with: {
					author: true,
				},
			}),
			db.$count(postsTable, builtFilters.where),
		]);

		return {
			data: res,
			meta: this.getMeta(filters, total),
		} as unknown as TSelectArray;
	}
	override get orderFieldMap(): PostsOrderByMap {
		return {
			createdAt: postsTable.createdAt,
			title: postsTable.title,
			author: postsTable.authorId,
			likesCount: this.likesCountSql,
		};
	}
	override get defaultOrderField(): SQL<unknown> | AnyColumn {
		return this.likesCountSql;
	}

	override getSearchMap(query: string): PostsSearchQueryMap {
		const cleanQuery = this.cleanQuery(query);
		const authorCondition = cleanQuery
			? exists(
					db
						.select()
						.from(user)
						.where(and(eq(user.id, postsTable.authorId), ilike(user.name, cleanQuery))),
				)
			: undefined;

		return {
			author: authorCondition,
			title: this.ilikeQuery(postsTable.title, query),
		};
	}
	constructor() {
		super({
			entity: postsTable,
			likesTable: postLikes,
		});
	}
}

export const PostsService = new _PostService();
