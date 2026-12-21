import {
	type Municipality,
	type MunicipalityDetails,
	type MunicipalityInsertBody,
	type MunicipalitySearchFilter,
	municipalitySearchFilterSchema,
	type MunicipalitySearchFilterTSchema,
	type MunicipalitySearchResult,
	type MunicipalityUpdateBody,
} from "@schemas/location_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";

import type { AuthUser } from "@/auth/user_class";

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

	override getSearchMap(_query: string): InferSearchFieldMap<MunicipalitySearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override get orderFieldMap(): InferOrderByMap<MunicipalitySearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override insertImpl(_data: MunicipalityInsertBody, _user: AuthUser): Promise<string> {
		throw new Error("Method not implemented.");
	}

	override updateImpl(
		_id: string,
		_data: MunicipalityUpdateBody,
		_user: AuthUser,
	): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override deleteImpl(_id: string, _user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override selectByIdImpl(
		_id: string,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<MunicipalityDetails | undefined> {
		throw new Error("Method not implemented.");
	}

	override search(
		_filters: MunicipalitySearchFilter,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<MunicipalitySearchResult> {
		throw new Error("Method not implemented.");
	}
}

export const MunicipalityService = new _MunicipalityService();
