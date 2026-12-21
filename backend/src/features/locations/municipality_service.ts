import { municipalities, wards, type WardDbInsert } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	municipalitySearchFilterSchema,
	type Municipality,
	type MunicipalityDetails,
	type MunicipalityInsertBody,
	type MunicipalitySearchFilter,
	type MunicipalitySearchFilterTSchema,
	type MunicipalitySearchResult,
	type MunicipalityUpdateBody,
} from "@schemas/location_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { issues } from "@tables/issues";
import { eq } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";

class _MunicipalityService extends BaseService<
	MunicipalityInsertBody,
	MunicipalityUpdateBody,
	Municipality,
	MunicipalityDetails,
	MunicipalitySearchResult,
	MunicipalitySearchFilterTSchema,
	MunicipalitySearchFilter
> {
	override get table(): BaseTable {
		return municipalities;
	}

	constructor() {
		super("municipalities", municipalitySearchFilterSchema);
	}

	override getSearchMap(query: string): InferSearchFieldMap<MunicipalitySearchFilterTSchema> {
		return {
			name: ilike(municipalities.name, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<MunicipalitySearchFilterTSchema> {
		return {
			name: municipalities.name,
		};
	}

	override async insertImpl(
		data: InsertPrepare<MunicipalityInsertBody>,
		_user: AuthUser,
	): Promise<void> {
		await db.transaction(async (tx) => {
			const { wards: _wards, ...realData } = data;
			await tx.insert(municipalities).values(realData);

			/// after the municipality add the wards,
			if (_wards.length < 1) {
				return;
			}

			const cleanData = _wards.map((w): WardDbInsert => {
				return {
					municipalityId: data.id,
					...w,
				};
			});

			await tx.insert(wards).values(cleanData);
		});
	}

	override async updateImpl(
		id: string,
		data: MunicipalityUpdateBody,
		_user: AuthUser,
	): Promise<void> {
		await db.transaction(async (tx) => {
			const { wards: newWards, ...municipalityData } = data;
			if (Object.keys(municipalityData).length > 0) {
				await tx
					.update(municipalities)
					.set(municipalityData)
					.where(eq(municipalities.id, id));
			}

			if (newWards !== undefined) {
				await tx.delete(wards).where(eq(wards.municipalityId, id));
				if (newWards.length > 0) {
					await tx.insert(wards).values(
						newWards.map((w): WardDbInsert => ({ municipalityId: id, ...w })),
					);
				}
			}
		});
	}

	override async deleteImpl(id: string, _user: AuthUser): Promise<void> {
		const [linkedIssue] = await db
			.select({ id: issues.id })
			.from(issues)
			.where(eq(issues.municipalityId, id))
			.limit(1);

		if (linkedIssue) {
			throw BadRequestError("Cannot delete municipality because it has linked issues.");
		}

		await db.delete(municipalities).where(eq(municipalities.id, id));
	}

	override async selectByIdImpl(
		id: string,
		_user: AppUser,
		_baseConditions?: SqlQuery[],
	): Promise<MunicipalityDetails | undefined> {
		return await db.query.municipalities.findFirst({
			where: eq(municipalities.id, id),
			with: {
				wards: true,
			},
		});
	}

	override async search(
		filters: MunicipalitySearchFilter,
		_user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<MunicipalitySearchResult> {
		const dbFilters = this.buildDbFilters(filters, baseConditions);

		const [data, totalItems] = await Promise.all([
			db.query.municipalities.findMany({ ...dbFilters }),
			db.$count(municipalities, dbFilters.where),
		]);

		return {
			data,
			meta: this.getMeta(filters, totalItems),
		};
	}
}

export const MunicipalityService = new _MunicipalityService();
