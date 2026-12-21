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

import type { AuthUser } from "@/auth/user_class";
import { DatabaseError } from "@/error_handler";

import { BaseService, type SqlQuery } from "../base_service";

class _MunicipalityService extends BaseService<
	MunicipalityInsertBody,
	MunicipalityUpdateBody,
	Municipality,
	MunicipalityDetails,
	MunicipalitySearchResult,
	MunicipalitySearchFilterTSchema,
	MunicipalitySearchFilter
> {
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

	override async insertImpl(data: MunicipalityInsertBody, user: AuthUser): Promise<string> {
		return await db.transaction(async (tx) => {
			const { wards: _wards, ...realData } = data;
			const id = await tx
				.insert(municipalities)
				.values(realData)
				.returning({ id: municipalities.id });

			const insertedId = id[0]?.id ?? undefined;
			if (!insertedId) {
				throw DatabaseError("Failed to insert municipality");
			}

			/// after the municipality add the wards,
			if (_wards.length < 1) {
				return insertedId;
			}

			const cleanData = _wards.map((w): WardDbInsert => {
				return {
					municipalityId: insertedId,
					...w,
				};
			});

			await tx.insert(wards).values(cleanData);

			return insertedId;
		});
	}

	override updateImpl(id: string, data: MunicipalityUpdateBody, user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override deleteImpl(id: string, user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override selectByIdImpl(
		id: string,
		user: AuthUser,
		baseConditions?: SqlQuery[],
	): Promise<MunicipalityDetails | undefined> {
		throw new Error("Method not implemented.");
	}

	override search(
		filters: MunicipalitySearchFilter,
		user: AuthUser,
		baseConditions?: SqlQuery[],
	): Promise<MunicipalitySearchResult> {
		throw new Error("Method not implemented.");
	}
}

export const MunicipalityService = new _MunicipalityService();
