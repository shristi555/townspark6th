import { db } from "@database/db";
import { issueCategories, issues } from "@database/tables";
import type {
    CreateIssueCategoryBody,
    IssueCategory,
    IssueCategoryListResponse,
    IssueCategoryQuery,
    IssueCategorySummary,
    UpdateIssueCategoryBody,
} from "@database/typebox_types/category_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { ConflictError, NotFoundError } from "@error";
import { cleanIlike } from "@orm/core";
import { and, asc, count, eq, ne, or } from "drizzle-orm";

import { buildPaginationMeta, isUuid, normalizePagination } from "@/features/shared/query_utils";

export function serializeCategorySummary(
	row: typeof issueCategories.$inferSelect,
): IssueCategorySummary {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		shortName: row.shortName,
		iconName: row.iconName,
		displayOrder: row.displayOrder,
	};
}

export function serializeCategory(row: typeof issueCategories.$inferSelect): IssueCategory {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		shortName: row.shortName,
		iconName: row.iconName,
		displayOrder: row.displayOrder,
		isActive: Boolean(row.isActive),
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

export const CategoriesService = {
	async listCategories(query: IssueCategoryQuery): Promise<IssueCategoryListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		if (query.isActive !== undefined) {
			conditions.push(eq(issueCategories.isActive, query.isActive));
		}

		if (query.searchQuery?.trim()) {
			const nameCond = cleanIlike(issueCategories.name, query.searchQuery);
			const shortCond = cleanIlike(issueCategories.shortName, query.searchQuery);
			const slugCond = cleanIlike(issueCategories.slug, query.searchQuery);
			const searchOr = or(nameCond, shortCond, slugCond);
			if (searchOr) conditions.push(searchOr);
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(issueCategories)
				.where(whereClause)
				.orderBy(asc(issueCategories.displayOrder), asc(issueCategories.name))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(issueCategories).where(whereClause),
		]);

		return {
			data: rows.map(serializeCategory),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async getCategoryByIdOrSlug(idOrSlug: string): Promise<IssueCategory> {
		const condition = isUuid(idOrSlug)
			? eq(issueCategories.id, idOrSlug)
			: eq(issueCategories.slug, idOrSlug);

		const [category] = await db.select().from(issueCategories).where(condition).limit(1);
		if (!category) {
			throw NotFoundError(`Issue category '${idOrSlug}' not found.`, {
				operation: "getCategoryByIdOrSlug",
				meta: { idOrSlug },
			});
		}
		return serializeCategory(category);
	},

	async createCategory(body: CreateIssueCategoryBody): Promise<IssueCategory> {
		const [existing] = await db
			.select({ id: issueCategories.id })
			.from(issueCategories)
			.where(eq(issueCategories.slug, body.slug))
			.limit(1);

		if (existing) {
			throw ConflictError(`Issue category with slug '${body.slug}' already exists.`, {
				operation: "createCategory",
				meta: { slug: body.slug },
			});
		}

		const [created] = await db
			.insert(issueCategories)
			.values({
				slug: body.slug,
				name: body.name,
				shortName: body.shortName,
				iconName: body.iconName,
				displayOrder: body.displayOrder ?? 0,
				isActive: body.isActive ?? true,
			})
			.returning();

		if (!created) {
			throw NotFoundError("Failed to create issue category.");
		}

		return serializeCategory(created);
	},

	async updateCategory(id: string, body: UpdateIssueCategoryBody): Promise<IssueCategory> {
		const [existing] = await db
			.select()
			.from(issueCategories)
			.where(eq(issueCategories.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Issue category '${id}' not found.`, {
				operation: "updateCategory",
				meta: { id },
			});
		}

		if (body.slug && body.slug !== existing.slug) {
			const [slugTaken] = await db
				.select({ id: issueCategories.id })
				.from(issueCategories)
				.where(and(eq(issueCategories.slug, body.slug), ne(issueCategories.id, id)))
				.limit(1);
			if (slugTaken) {
				throw ConflictError(`Issue category with slug '${body.slug}' already exists.`, {
					operation: "updateCategory",
					meta: { id, slug: body.slug },
				});
			}
		}

		const updateValues: Partial<typeof issueCategories.$inferInsert> = {};
		if (body.slug !== undefined) updateValues.slug = body.slug;
		if (body.name !== undefined) updateValues.name = body.name;
		if (body.shortName !== undefined) updateValues.shortName = body.shortName;
		if (body.iconName !== undefined) updateValues.iconName = body.iconName;
		if (body.displayOrder !== undefined) updateValues.displayOrder = body.displayOrder;
		if (body.isActive !== undefined) updateValues.isActive = body.isActive;

		const [updated] = await db
			.update(issueCategories)
			.set(updateValues)
			.where(eq(issueCategories.id, id))
			.returning();

		return serializeCategory(updated ?? existing);
	},

	async deleteCategory(id: string): Promise<DeleteResponse> {
		const [existing] = await db
			.select({ id: issueCategories.id })
			.from(issueCategories)
			.where(eq(issueCategories.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Issue category '${id}' not found.`, {
				operation: "deleteCategory",
				meta: { id },
			});
		}

		const [linkedIssue] = await db
			.select({ id: issues.id })
			.from(issues)
			.where(eq(issues.categoryId, id))
			.limit(1);

		if (linkedIssue) {
			throw ConflictError(
				"Cannot delete category because civic issues still reference it. Soft-disable it with isActive=false instead.",
				{ operation: "deleteCategory", meta: { id } },
			);
		}

		await db.delete(issueCategories).where(eq(issueCategories.id, id));
		return { success: true };
	},
};
