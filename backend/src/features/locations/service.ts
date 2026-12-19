import { db } from "@database/db";
import { issues, municipalities, wards } from "@database/tables";
import type {
    CreateMunicipalityBody,
    CreateWardBody,
    Municipality,
    MunicipalityListResponse,
    MunicipalityQuery,
    MunicipalitySummary,
    MunicipalityWithWards,
    ResolvedLocationResponse,
    ResolveLocationQuery,
    UpdateMunicipalityBody,
    UpdateWardBody,
    Ward,
    WardDetail,
    WardListResponse,
    WardQuery,
    WardSummary,
} from "@database/typebox_types/location_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { ConflictError, NotFoundError } from "@error";
import {
    cleanIlike,
    geometrySql,
    haversineDistanceMeters,
    isPg,
    pointInMultiPolygon,
} from "@orm/core";
import { and, asc, count, eq, isNotNull, ne, or } from "drizzle-orm";

import {
    buildPaginationMeta,
    isUuid,
    normalizePagination,
    toFixedCoord,
    toNullableNumber,
    toRequiredNumber,
} from "@/features/shared/query_utils";

const MAX_CENTROID_FALLBACK_METERS = 35_000;

export function serializeMunicipalitySummary(
	row: typeof municipalities.$inferSelect,
): MunicipalitySummary {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		shortName: row.shortName,
		regionName: row.regionName ?? null,
		centerLatitude: toRequiredNumber(row.centerLatitude),
		centerLongitude: toRequiredNumber(row.centerLongitude),
		totalWards: row.totalWards,
	};
}

export function serializeMunicipality(
	row: typeof municipalities.$inferSelect,
	includeBoundary = false,
): Municipality {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		shortName: row.shortName,
		regionName: row.regionName ?? null,
		countryCode: row.countryCode,
		centerLatitude: toRequiredNumber(row.centerLatitude),
		centerLongitude: toRequiredNumber(row.centerLongitude),
		...(includeBoundary ? { boundaryGeog: row.boundaryGeog ?? null } : {}),
		totalWards: row.totalWards,
		isActive: Boolean(row.isActive),
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

export function serializeWardSummary(row: typeof wards.$inferSelect): WardSummary {
	return {
		id: row.id,
		municipalityId: row.municipalityId,
		wardNumber: row.wardNumber,
		neighborhoodLabel: row.neighborhoodLabel,
		officeDeskName: row.officeDeskName ?? null,
		centerLatitude: toNullableNumber(row.centerLatitude),
		centerLongitude: toNullableNumber(row.centerLongitude),
	};
}

export function serializeWard(row: typeof wards.$inferSelect, includeBoundary = false): Ward {
	return {
		id: row.id,
		municipalityId: row.municipalityId,
		wardNumber: row.wardNumber,
		neighborhoodLabel: row.neighborhoodLabel,
		officeDeskName: row.officeDeskName ?? null,
		centerLatitude: toNullableNumber(row.centerLatitude),
		centerLongitude: toNullableNumber(row.centerLongitude),
		...(includeBoundary ? { boundaryGeog: row.boundaryGeog ?? null } : {}),
		isActive: Boolean(row.isActive),
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

export const LocationsService = {
	async listMunicipalities(query: MunicipalityQuery): Promise<MunicipalityListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		if (query.isActive !== undefined) {
			conditions.push(eq(municipalities.isActive, query.isActive));
		}

		if (query.searchQuery?.trim()) {
			const nameCond = cleanIlike(municipalities.name, query.searchQuery);
			const shortCond = cleanIlike(municipalities.shortName, query.searchQuery);
			const regionCond = cleanIlike(municipalities.regionName, query.searchQuery);
			const slugCond = cleanIlike(municipalities.slug, query.searchQuery);
			const searchOr = or(nameCond, shortCond, regionCond, slugCond);
			if (searchOr) conditions.push(searchOr);
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(municipalities)
				.where(whereClause)
				.orderBy(asc(municipalities.name))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(municipalities).where(whereClause),
		]);

		const includeBoundary = Boolean(query.includeBoundary);
		return {
			data: rows.map((row) => serializeMunicipality(row, includeBoundary)),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async getMunicipalityByIdOrSlug(
		idOrSlug: string,
		includeBoundary = false,
	): Promise<MunicipalityWithWards> {
		const condition = isUuid(idOrSlug)
			? eq(municipalities.id, idOrSlug)
			: eq(municipalities.slug, idOrSlug);

		const [municipality] = await db.select().from(municipalities).where(condition).limit(1);
		if (!municipality) {
			throw NotFoundError(`Municipality '${idOrSlug}' not found.`, {
				operation: "getMunicipalityByIdOrSlug",
				meta: { idOrSlug },
			});
		}

		const wardRows = await db
			.select()
			.from(wards)
			.where(and(eq(wards.municipalityId, municipality.id), eq(wards.isActive, true)))
			.orderBy(asc(wards.wardNumber));

		return {
			...serializeMunicipality(municipality, includeBoundary),
			wards: wardRows.map(serializeWardSummary),
		};
	},

	async createMunicipality(body: CreateMunicipalityBody): Promise<Municipality> {
		const [existing] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.slug, body.slug))
			.limit(1);

		if (existing) {
			throw ConflictError(`Municipality with slug '${body.slug}' already exists.`, {
				operation: "createMunicipality",
				meta: { slug: body.slug },
			});
		}

		const [created] = await db
			.insert(municipalities)
			.values({
				slug: body.slug,
				name: body.name,
				shortName: body.shortName,
				regionName: body.regionName ?? null,
				countryCode: body.countryCode ?? "NP",
				centerLatitude: toFixedCoord(body.centerLatitude),
				centerLongitude: toFixedCoord(body.centerLongitude),
				boundaryGeog: body.boundaryGeog ?? null,
				totalWards: body.totalWards,
				isActive: body.isActive ?? true,
			})
			.returning();

		if (!created) {
			throw NotFoundError("Failed to create municipality.");
		}

		return serializeMunicipality(created, Boolean(body.boundaryGeog));
	},

	async updateMunicipality(id: string, body: UpdateMunicipalityBody): Promise<Municipality> {
		const [existing] = await db
			.select()
			.from(municipalities)
			.where(eq(municipalities.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Municipality '${id}' not found.`, {
				operation: "updateMunicipality",
				meta: { id },
			});
		}

		if (body.slug && body.slug !== existing.slug) {
			const [slugTaken] = await db
				.select({ id: municipalities.id })
				.from(municipalities)
				.where(and(eq(municipalities.slug, body.slug), ne(municipalities.id, id)))
				.limit(1);
			if (slugTaken) {
				throw ConflictError(`Municipality with slug '${body.slug}' already exists.`, {
					operation: "updateMunicipality",
					meta: { id, slug: body.slug },
				});
			}
		}

		const updateValues: Partial<typeof municipalities.$inferInsert> = {};
		if (body.slug !== undefined) updateValues.slug = body.slug;
		if (body.name !== undefined) updateValues.name = body.name;
		if (body.shortName !== undefined) updateValues.shortName = body.shortName;
		if (body.regionName !== undefined) updateValues.regionName = body.regionName;
		if (body.countryCode !== undefined) updateValues.countryCode = body.countryCode;
		if (body.centerLatitude !== undefined)
			updateValues.centerLatitude = toFixedCoord(body.centerLatitude);
		if (body.centerLongitude !== undefined)
			updateValues.centerLongitude = toFixedCoord(body.centerLongitude);
		if (body.boundaryGeog !== undefined) updateValues.boundaryGeog = body.boundaryGeog;
		if (body.totalWards !== undefined) updateValues.totalWards = body.totalWards;
		if (body.isActive !== undefined) updateValues.isActive = body.isActive;

		const [updated] = await db
			.update(municipalities)
			.set(updateValues)
			.where(eq(municipalities.id, id))
			.returning();

		return serializeMunicipality(updated ?? existing, body.boundaryGeog !== undefined);
	},

	async deleteMunicipality(id: string): Promise<DeleteResponse> {
		const [existing] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Municipality '${id}' not found.`, {
				operation: "deleteMunicipality",
				meta: { id },
			});
		}

		const [linkedIssue] = await db
			.select({ id: issues.id })
			.from(issues)
			.where(eq(issues.municipalityId, id))
			.limit(1);

		if (linkedIssue) {
			throw ConflictError(
				"Cannot delete municipality because civic issues are still linked to it. Deactivate it instead.",
				{ operation: "deleteMunicipality", meta: { id } },
			);
		}

		await db.delete(municipalities).where(eq(municipalities.id, id));
		return { success: true };
	},

	async listWards(query: WardQuery): Promise<WardListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		if (query.municipalityId) {
			conditions.push(eq(wards.municipalityId, query.municipalityId));
		}
		if (query.isActive !== undefined) {
			conditions.push(eq(wards.isActive, query.isActive));
		}
		if (query.searchQuery?.trim()) {
			const labelCond = cleanIlike(wards.neighborhoodLabel, query.searchQuery);
			const deskCond = cleanIlike(wards.officeDeskName, query.searchQuery);
			const searchOr = or(labelCond, deskCond);
			if (searchOr) conditions.push(searchOr);
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(wards)
				.where(whereClause)
				.orderBy(asc(wards.municipalityId), asc(wards.wardNumber))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(wards).where(whereClause),
		]);

		const includeBoundary = Boolean(query.includeBoundary);
		return {
			data: rows.map((row) => serializeWard(row, includeBoundary)),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async getWardById(id: string, includeBoundary = false): Promise<WardDetail> {
		const [row] = await db
			.select({
				ward: wards,
				municipality: municipalities,
			})
			.from(wards)
			.innerJoin(municipalities, eq(wards.municipalityId, municipalities.id))
			.where(eq(wards.id, id))
			.limit(1);

		if (!row) {
			throw NotFoundError(`Ward '${id}' not found.`, {
				operation: "getWardById",
				meta: { id },
			});
		}

		return {
			...serializeWard(row.ward, includeBoundary),
			municipality: serializeMunicipalitySummary(row.municipality),
		};
	},

	async createWard(body: CreateWardBody): Promise<Ward> {
		const [municipality] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.id, body.municipalityId))
			.limit(1);

		if (!municipality) {
			throw NotFoundError(`Parent municipality '${body.municipalityId}' not found.`, {
				operation: "createWard",
				meta: { municipalityId: body.municipalityId },
			});
		}

		const [duplicate] = await db
			.select({ id: wards.id })
			.from(wards)
			.where(
				and(
					eq(wards.municipalityId, body.municipalityId),
					eq(wards.wardNumber, body.wardNumber),
				),
			)
			.limit(1);

		if (duplicate) {
			throw ConflictError(
				`Ward ${body.wardNumber} already exists in municipality '${body.municipalityId}'.`,
				{
					operation: "createWard",
					meta: { municipalityId: body.municipalityId, wardNumber: body.wardNumber },
				},
			);
		}

		const [created] = await db
			.insert(wards)
			.values({
				municipalityId: body.municipalityId,
				wardNumber: body.wardNumber,
				neighborhoodLabel: body.neighborhoodLabel,
				officeDeskName: body.officeDeskName ?? null,
				centerLatitude:
					body.centerLatitude !== undefined && body.centerLatitude !== null
						? toFixedCoord(body.centerLatitude)
						: null,
				centerLongitude:
					body.centerLongitude !== undefined && body.centerLongitude !== null
						? toFixedCoord(body.centerLongitude)
						: null,
				boundaryGeog: body.boundaryGeog ?? null,
				isActive: body.isActive ?? true,
			})
			.returning();

		if (!created) {
			throw NotFoundError("Failed to create ward.");
		}

		return serializeWard(created, Boolean(body.boundaryGeog));
	},

	async updateWard(id: string, body: UpdateWardBody): Promise<Ward> {
		const [existing] = await db.select().from(wards).where(eq(wards.id, id)).limit(1);
		if (!existing) {
			throw NotFoundError(`Ward '${id}' not found.`, {
				operation: "updateWard",
				meta: { id },
			});
		}

		if (body.wardNumber !== undefined && body.wardNumber !== existing.wardNumber) {
			const [duplicate] = await db
				.select({ id: wards.id })
				.from(wards)
				.where(
					and(
						eq(wards.municipalityId, existing.municipalityId),
						eq(wards.wardNumber, body.wardNumber),
						ne(wards.id, id),
					),
				)
				.limit(1);

			if (duplicate) {
				throw ConflictError(`Ward ${body.wardNumber} already exists in this municipality.`, {
					operation: "updateWard",
					meta: { id, wardNumber: body.wardNumber },
				});
			}
		}

		const updateValues: Partial<typeof wards.$inferInsert> = {};
		if (body.wardNumber !== undefined) updateValues.wardNumber = body.wardNumber;
		if (body.neighborhoodLabel !== undefined)
			updateValues.neighborhoodLabel = body.neighborhoodLabel;
		if (body.officeDeskName !== undefined) updateValues.officeDeskName = body.officeDeskName;
		if (body.centerLatitude !== undefined) {
			updateValues.centerLatitude =
				body.centerLatitude === null ? null : toFixedCoord(body.centerLatitude);
		}
		if (body.centerLongitude !== undefined) {
			updateValues.centerLongitude =
				body.centerLongitude === null ? null : toFixedCoord(body.centerLongitude);
		}
		if (body.boundaryGeog !== undefined) updateValues.boundaryGeog = body.boundaryGeog;
		if (body.isActive !== undefined) updateValues.isActive = body.isActive;

		const [updated] = await db
			.update(wards)
			.set(updateValues)
			.where(eq(wards.id, id))
			.returning();

		return serializeWard(updated ?? existing, body.boundaryGeog !== undefined);
	},

	async deleteWard(id: string): Promise<DeleteResponse> {
		const [existing] = await db
			.select({ id: wards.id })
			.from(wards)
			.where(eq(wards.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Ward '${id}' not found.`, {
				operation: "deleteWard",
				meta: { id },
			});
		}

		const [linkedIssue] = await db
			.select({ id: issues.id })
			.from(issues)
			.where(eq(issues.wardId, id))
			.limit(1);

		if (linkedIssue) {
			throw ConflictError(
				"Cannot delete ward because civic issues are still linked to it. Deactivate it instead.",
				{ operation: "deleteWard", meta: { id } },
			);
		}

		await db.delete(wards).where(eq(wards.id, id));
		return { success: true };
	},

	async resolveLocation(query: ResolveLocationQuery): Promise<ResolvedLocationResponse> {
		const { latitude, longitude } = query;

		let matchedMunicipality: typeof municipalities.$inferSelect | undefined;
		let matchedWard: typeof wards.$inferSelect | undefined;

		// 1. Polygon containment first
		if (isPg) {
			const [pgMuni] = await db
				.select()
				.from(municipalities)
				.where(
					and(
						eq(municipalities.isActive, true),
						isNotNull(municipalities.boundaryGeog),
						geometrySql.coversPoint(municipalities.boundaryGeog, [longitude, latitude]),
					),
				)
				.limit(1);
			matchedMunicipality = pgMuni;

			const [pgWard] = await db
				.select()
				.from(wards)
				.where(
					and(
						eq(wards.isActive, true),
						isNotNull(wards.boundaryGeog),
						...(matchedMunicipality
							? [eq(wards.municipalityId, matchedMunicipality.id)]
							: []),
						geometrySql.coversPoint(wards.boundaryGeog, [longitude, latitude]),
					),
				)
				.limit(1);
			matchedWard = pgWard;
		} else {
			const activeMunis = await db
				.select()
				.from(municipalities)
				.where(eq(municipalities.isActive, true));

			matchedMunicipality = activeMunis.find(
				(m) => m.boundaryGeog && pointInMultiPolygon(longitude, latitude, m.boundaryGeog),
			);

			const wardQueryConditions = [eq(wards.isActive, true)];
			if (matchedMunicipality) {
				wardQueryConditions.push(eq(wards.municipalityId, matchedMunicipality.id));
			}
			const candidateWards = await db
				.select()
				.from(wards)
				.where(and(...wardQueryConditions));

			matchedWard = candidateWards.find(
				(w) => w.boundaryGeog && pointInMultiPolygon(longitude, latitude, w.boundaryGeog),
			);

			// If a ward polygon matched before a municipality polygon, load its parent municipality
			if (!matchedMunicipality && matchedWard) {
				matchedMunicipality = activeMunis.find((m) => m.id === matchedWard?.municipalityId);
			}

			// 2. Nearest centroid fallback when polygons are absent or unmatched
			if (!matchedMunicipality && activeMunis.length > 0) {
				let bestDist = Infinity;
				for (const m of activeMunis) {
					const dist = haversineDistanceMeters(
						latitude,
						longitude,
						toRequiredNumber(m.centerLatitude),
						toRequiredNumber(m.centerLongitude),
					);
					if (dist < bestDist && dist <= MAX_CENTROID_FALLBACK_METERS) {
						bestDist = dist;
						matchedMunicipality = m;
					}
				}
			}
		}

		// If PG polygon matched ward without municipality, resolve parent municipality
		if (!matchedMunicipality && matchedWard) {
			const [parentMuni] = await db
				.select()
				.from(municipalities)
				.where(eq(municipalities.id, matchedWard.municipalityId))
				.limit(1);
			matchedMunicipality = parentMuni;
		}

		// PG centroid fallback if still no municipality matched
		if (isPg && !matchedMunicipality) {
			const activeMunis = await db
				.select()
				.from(municipalities)
				.where(eq(municipalities.isActive, true));
			let bestDist = Infinity;
			for (const m of activeMunis) {
				const dist = haversineDistanceMeters(
					latitude,
					longitude,
					toRequiredNumber(m.centerLatitude),
					toRequiredNumber(m.centerLongitude),
				);
				if (dist < bestDist && dist <= MAX_CENTROID_FALLBACK_METERS) {
					bestDist = dist;
					matchedMunicipality = m;
				}
			}
		}

		// Ward centroid fallback within matched municipality
		if (matchedMunicipality && !matchedWard) {
			const muniWards = await db
				.select()
				.from(wards)
				.where(and(eq(wards.municipalityId, matchedMunicipality.id), eq(wards.isActive, true)));
			let bestDist = Infinity;
			for (const w of muniWards) {
				if (w.centerLatitude === null || w.centerLongitude === null) continue;
				const dist = haversineDistanceMeters(
					latitude,
					longitude,
					toRequiredNumber(w.centerLatitude),
					toRequiredNumber(w.centerLongitude),
				);
				if (dist < bestDist) {
					bestDist = dist;
					matchedWard = w;
				}
			}
		}

		return {
			municipality: matchedMunicipality ? serializeMunicipalitySummary(matchedMunicipality) : null,
			ward: matchedWard ? serializeWardSummary(matchedWard) : null,
		};
	},
};
