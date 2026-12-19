import { db } from "@orm/client";
import { type AnyColumn, ilike } from "@orm/core";
import { geometrySql } from "@orm/geometry-types";
import type { IssueComment, IssueCommentDetails } from "@schemas/issue_comment_models";
import {
	type Issue,
	type IssueDetails,
	type IssueInsertBody,
	type IssueSearchFields,
	type IssueSearchFilter,
	issueSearchFilterSchema,
	type IssueSearchFilterTSchema,
	type IssueSearchResult,
	type IssueUpdateBody,
} from "@schemas/issue_models";
import type { IssueProgress } from "@schemas/issue_progress_models";
import type { Municipality } from "@schemas/location_models";
import type { InferOrderByMap } from "@schemas/search_filters";
import { user as userTable } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issueComments, issues, issueUpdates } from "@tables/issues";
import { municipalities } from "@tables/locations";
import { and, desc, eq, inArray, ne, sql, type SQL } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import {
	BadRequestError,
	ForbiddenError,
	InternalServerError,
	NotFoundError,
} from "@/error_handler";

import { BaseService, type SqlQuery } from "../base_service";

type IssueSelect = Issue;
type IssueDetailsSelect = IssueDetails;

/** Mean earth radius in meters, used by the haversine distance. */
const EARTH_RADIUS_METERS = 6_371_008.8;

/** Radius (meters) in which issues of the same category are considered "related". */
const RELATED_ISSUES_RADIUS_METERS = 1000;
const RELATED_ISSUES_LIMIT = 10;

/**
 * Raw SQL: the municipality an issue belongs to.
 *
 * Issues do not store a `municipality_id`; the municipality is whichever one has its
 * centre nearest (haversine distance) to the issue location. The locations are stored as
 * json `[lat, lng]` text, hence the `json_extract` calls.
 *
 * It is a *correlated scalar subquery*, so it is only valid inside a query where the
 * `issues` table is in scope (select / where / order by of a query built `from(issues)`).
 *
 * Ties are broken by municipality id so that the result is deterministic.
 */
function nearestMunicipalityColumn(column: "id" | "name"): SQL<string | null> {
	// `nearest_m` is a plain alias, nothing user provided is ever interpolated into the raw parts.
	const mLat = sql`json_extract(nearest_m.location, '$[0]')`;
	const mLng = sql`json_extract(nearest_m.location, '$[1]')`;
	const iLat = sql`json_extract(${issues.location}, '$[0]')`;
	const iLng = sql`json_extract(${issues.location}, '$[1]')`;

	const distance = sql`(
		2.0 * ${EARTH_RADIUS_METERS} * asin(min(1.0, sqrt(
			pow(sin(radians((${iLat} - ${mLat}) / 2.0)), 2) +
			cos(radians(${mLat})) * cos(radians(${iLat})) *
			pow(sin(radians((${iLng} - ${mLng}) / 2.0)), 2)
		)))
	)`;

	const selected = sql.raw(`nearest_m.${column}`);

	return sql<string | null>`(
		SELECT ${selected}
		FROM municipalities AS nearest_m
		ORDER BY ${distance} ASC, nearest_m.id ASC
		LIMIT 1
	)`;
}

const nearestMunicipalityId = nearestMunicipalityColumn("id");
const nearestMunicipalityName = nearestMunicipalityColumn("name");

interface QueryOptions {
	where?: SQL;
	orderBy?: (SQL | AnyColumn)[];
	limit?: number;
	offset?: number;
}

class _IssueService extends BaseService<
	IssueInsertBody,
	IssueUpdateBody,
	IssueSelect,
	IssueDetailsSelect,
	IssueSearchResult,
	IssueSearchFilterTSchema,
	IssueSearchFilter
> {
	constructor() {
		super("issues", issueSearchFilterSchema);
	}

	// ---------------------------------------------------------------------
	// search / order maps
	// ---------------------------------------------------------------------

	override getSearchMap(query: string): Record<IssueSearchFields, SQL | undefined> {
		return {
			name: ilike(issues.name, query),
			category: ilike(issueCategories.name, query),
			municipality_name: ilike(nearestMunicipalityName, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<IssueSearchFilterTSchema> {
		return {
			name: issues.name,
			category: issueCategories.name,
			municipality_name: nearestMunicipalityName,
		};
	}

	// ---------------------------------------------------------------------
	// CRUD implementations
	// ---------------------------------------------------------------------

	async insertImpl(data: IssueInsertBody, user: AuthUser): Promise<string> {
		await this.assertCategoryExists(data.categoryId, user);
		await this.assertMunicipalityExists(data.municipalityId, user);

		const images = await this.saveAllFiles(this.toFileList(data.images), user);

		try {
			const [inserted] = await db
				.insert(issues)
				.values({
					reporterId: user.id,
					categoryId: data.categoryId,
					name: data.name,
					description: data.description,
					location: data.location,
					images,
					// status, counters and timestamps come from the column defaults
				})
				.returning({ id: issues.id });

			if (!inserted) {
				throw new Error("Insert returned no rows");
			}
			return inserted.id;
		} catch (error) {
			// the row was not created, do not leave orphan files behind
			await this.removeFilesQuietly(images);
			throw error;
		}
	}

	async updateImpl(id: string, data: IssueUpdateBody, user: AuthUser): Promise<void> {
		const existing = await this.getOwnedIssueRow(id, user, "update");

		if (data.categoryId !== undefined) {
			await this.assertCategoryExists(data.categoryId, user);
		}
		if (data.municipalityId !== undefined) {
			await this.assertMunicipalityExists(data.municipalityId, user);
		}

		// replace images only when new ones are actually uploaded
		const newFiles = this.toFileList(data.images);
		const newImages = newFiles.length ? await this.saveAllFiles(newFiles, user) : undefined;

		const changes: Partial<typeof issues.$inferInsert> = {};
		if (data.categoryId !== undefined) changes.categoryId = data.categoryId;
		if (data.name !== undefined) changes.name = data.name;
		if (data.description !== undefined) changes.description = data.description;
		if (data.location !== undefined) changes.location = data.location;
		if (newImages) changes.images = newImages;

		if (Object.keys(changes).length === 0) return;

		try {
			await db.update(issues).set(changes).where(eq(issues.id, id));
		} catch (error) {
			await this.removeFilesQuietly(newImages ?? []);
			throw error;
		}

		if (newImages) {
			await this.removeFilesQuietly(existing.images);
		}
	}

	async deleteImpl(id: string, user: AuthUser): Promise<void> {
		const existing = await this.getOwnedIssueRow(id, user, "delete");

		// likes, comments and progress updates are removed by the `on delete cascade`
		await db.delete(issues).where(eq(issues.id, id));

		await this.removeFilesQuietly(existing.images);
	}

	async selectByIdImpl(
		id: string,
		user: AuthUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueDetailsSelect | undefined> {
		const [issue] = await this.queryIssues({
			where: and(eq(issues.id, id), ...baseConditions),
			limit: 1,
		});
		if (!issue) return undefined;

		const [progress, comments, relatedIssues] = await Promise.all([
			this.getProgress(issue, user),
			this.getComments(issue.id),
			this.getRelatedIssues(issue),
		]);

		return { ...issue, progress, comments, relatedIssues };
	}

	async search(
		filters: IssueSearchFilter,
		_user: AuthUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueSearchResult> {
		const conditions = [
			...baseConditions,
			this.buildTimeRangeCondition(issues.createdAt, filters.timeRange),
		];

		// count first, so a page past the end is clamped *before* the offset is computed
		const countFilters = this.buildDbFilters(filters, conditions);
		const [countRow] = await db
			.select({ total: sql<number>`count(*)`.mapWith(Number) })
			.from(issues)
			.innerJoin(issueCategories, eq(issueCategories.id, issues.categoryId))
			.where(countFilters.where);
		const meta = this.getMeta(filters, countRow?.total ?? 0);

		const dbFilters = this.buildDbFilters(filters, conditions);
		// when no explicit order is requested the newest issues come first
		const orderBy = filters.orderByField
			? [dbFilters.orderBy, issues.id]
			: [desc(issues.createdAt), issues.id];

		const data = await this.queryIssues({
			where: dbFilters.where,
			orderBy: orderBy.filter((o) => o !== undefined),
			limit: meta.limit,
			offset: (meta.page - 1) * meta.limit,
		});

		return { meta, data };
	}

	// ---------------------------------------------------------------------
	// internals
	// ---------------------------------------------------------------------

	/**
	 * The one query used everywhere to read issues, it joins category and reporter,
	 * resolves the municipality by location and maps the rows to the `Issue` shape.
	 */
	private async queryIssues(options: QueryOptions): Promise<Issue[]> {
		const query = db
			.select({
				issue: issues,
				category: issueCategories,
				reporter: { id: userTable.id, name: userTable.name, image: userTable.image },
				municipalityId: nearestMunicipalityId,
			})
			.from(issues)
			.innerJoin(issueCategories, eq(issueCategories.id, issues.categoryId))
			.innerJoin(userTable, eq(userTable.id, issues.reporterId))
			.where(options.where)
			.orderBy(...(options.orderBy ?? [desc(issues.createdAt), issues.id]))
			.$dynamic();

		const rows = await (options.limit !== undefined
			? query.limit(options.limit).offset(options.offset ?? 0)
			: query);
		if (rows.length === 0) return [];

		const municipalityIds = [
			...new Set(rows.map((r) => r.municipalityId).filter((m): m is string => m !== null)),
		];
		const municipalityRows = municipalityIds.length
			? await db
					.select()
					.from(municipalities)
					.where(inArray(municipalities.id, municipalityIds))
			: [];
		const municipalityById = new Map<string, Municipality>(
			municipalityRows.map((m) => [
				m.id,
				{
					id: m.id,
					createdAt: m.createdAt,
					updatedAt: m.updatedAt,
					name: m.name,
					location: [m.location[0], m.location[1]],
				},
			]),
		);

		return rows.map(({ issue, category, reporter, municipalityId }) => {
			const municipality = municipalityId ? municipalityById.get(municipalityId) : undefined;
			if (!municipality) {
				throw InternalServerError("Issue has no municipality", {
					cause: `No municipality exists to resolve the location of issue ${issue.id}`,
					operation: "Issue municipality lookup",
				});
			}

			return {
				id: issue.id,
				createdAt: issue.createdAt,
				updatedAt: issue.updatedAt,
				reporterId: issue.reporterId,
				categoryId: issue.categoryId,
				municipalityId: municipality.id,
				name: issue.name,
				description: issue.description,
				location: [issue.location[0], issue.location[1]],
				status: issue.status,
				images: issue.images,
				likesCount: issue.likesCount,
				commentsCount: issue.commentsCount,
				category,
				reporter: { id: reporter.id, name: reporter.name, image: reporter.image ?? "" },
				municipality,
			};
		});
	}

	/** Pending/rejected progress updates are only visible to the reporter and admins. */
	private async getProgress(issue: Issue, user: AuthUser): Promise<IssueProgress[]> {
		const canSeeAll = user.isAdmin() || issue.reporterId === user.id;

		const rows = await db
			.select()
			.from(issueUpdates)
			.where(
				and(
					eq(issueUpdates.issueId, issue.id),
					canSeeAll ? undefined : eq(issueUpdates.review, "approved"),
				),
			)
			.orderBy(issueUpdates.createdAt, issueUpdates.id);

		return rows.map((row) => ({
			id: row.id,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			issueId: row.issueId,
			authorId: row.authorId,
			title: row.title,
			description: row.description,
			newStatus: row.newStatus,
			review: row.review,
			proofImages: row.proofImages,
		}));
	}

	/** Top level comments, each with all of its replies (replies of replies are flattened). */
	private async getComments(issueId: string): Promise<IssueCommentDetails[]> {
		const rows = await db
			.select()
			.from(issueComments)
			.where(eq(issueComments.issueId, issueId))
			.orderBy(issueComments.createdAt, issueComments.id);

		const byId = new Map(rows.map((r) => [r.id, r]));
		const toComment = (row: (typeof rows)[number]): IssueComment => ({
			id: row.id,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			issueId: row.issueId,
			userId: row.userId,
			parentId: row.parentId,
			body: row.body,
		});

		/** walks up to the top level comment, guarded against (impossible) cycles */
		const rootIdOf = (row: (typeof rows)[number]): string => {
			let current = row;
			const seen = new Set<string>();
			while (current.parentId && !seen.has(current.id)) {
				seen.add(current.id);
				const parent = byId.get(current.parentId);
				if (!parent) break;
				current = parent;
			}
			return current.id;
		};

		const topLevel = new Map<string, IssueCommentDetails>();
		for (const row of rows) {
			if (!row.parentId) topLevel.set(row.id, { ...toComment(row), replies: [] });
		}
		for (const row of rows) {
			if (!row.parentId) continue;
			topLevel.get(rootIdOf(row))?.replies.push(toComment(row));
		}

		return [...topLevel.values()];
	}

	/** Issues of the same category reported within {@link RELATED_ISSUES_RADIUS_METERS}, nearest first. */
	private getRelatedIssues(issue: Issue): Promise<Issue[]> {
		return this.queryIssues({
			where: and(
				ne(issues.id, issue.id),
				eq(issues.categoryId, issue.categoryId),
				geometrySql.isWithin(issues.location, RELATED_ISSUES_RADIUS_METERS, issue.location),
			),
			orderBy: [geometrySql.distanceMeters(issues.location, issue.location), issues.id],
			limit: RELATED_ISSUES_LIMIT,
		});
	}

	/** Loads the row and makes sure that the user is its reporter or an admin. */
	private async getOwnedIssueRow(id: string, user: AuthUser, action: "update" | "delete") {
		const [row] = await db
			.select({ reporterId: issues.reporterId, images: issues.images })
			.from(issues)
			.where(eq(issues.id, id));

		if (!row) {
			throw NotFoundError(`The issue you are trying to ${action} does not exist`, {
				user: user.errorContext,
				operation: `Database issue ${action}`,
			});
		}
		if (row.reporterId !== user.id && !user.isAdmin()) {
			throw ForbiddenError(`You can only ${action} the issues reported by you`, {
				user: user.errorContext,
				operation: `Database issue ${action}`,
			});
		}
		return row;
	}

	private async assertCategoryExists(categoryId: string, user: AppUser): Promise<void> {
		const [row] = await db
			.select({ id: issueCategories.id })
			.from(issueCategories)
			.where(eq(issueCategories.id, categoryId));
		if (!row) {
			throw BadRequestError("The selected category does not exist", {
				user: user.errorContext,
				cause: `Category ${categoryId} not found`,
			});
		}
	}

	private async assertMunicipalityExists(municipalityId: string, user: AppUser): Promise<void> {
		const [row] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.id, municipalityId));
		if (!row) {
			throw BadRequestError("The selected municipality does not exist", {
				user: user.errorContext,
				cause: `Municipality ${municipalityId} not found`,
			});
		}
	}

	/** multipart bodies may hand a single `File` instead of an array */
	private toFileList(files: File[] | File | undefined | null): File[] {
		if (!files) return [];
		return Array.isArray(files) ? files : [files];
	}

	/** Storage cleanup must never hide the real result/error of the operation. */
	private async removeFilesQuietly(storageKeys: string[]): Promise<void> {
		if (!storageKeys.length) return;
		const results = await Promise.allSettled(storageKeys.map((key) => this.s3.delete(key)));
		for (const result of results) {
			if (result.status === "rejected") {
				console.error("[issues] failed to remove file from storage:", result.reason);
			}
		}
	}
}

export const IssueService = new _IssueService();
