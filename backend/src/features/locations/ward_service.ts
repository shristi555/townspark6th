import {
	type Ward,
	type WardDetails,
	type WardInsertBody,
	type WardSearchFilter,
	wardSearchFilterSchema,
	type WardSearchFilterTSchema,
	type WardSearchResult,
	type WardUpdateBody,
} from "@schemas/location_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";

import type { AuthUser } from "@/auth/user_class";

import { BaseService, type SqlQuery } from "../base_service";

class _WardService extends BaseService<
	WardInsertBody,
	WardUpdateBody,
	Ward,
	WardDetails,
	WardSearchResult,
	WardSearchFilterTSchema,
	WardSearchFilter
> {
	constructor() {
		super("wards", wardSearchFilterSchema);
	}

	override getSearchMap(_query: string): InferSearchFieldMap<WardSearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override get orderFieldMap(): InferOrderByMap<WardSearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override insertImpl(_data: WardInsertBody, _user: AuthUser): Promise<string> {
		throw new Error("Method not implemented.");
	}

	override updateImpl(_id: string, _data: WardUpdateBody, _user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override deleteImpl(_id: string, _user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override selectByIdImpl(
		_id: string,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<WardDetails | undefined> {
		throw new Error("Method not implemented.");
	}

	override search(
		_filters: WardSearchFilter,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<WardSearchResult> {
		throw new Error("Method not implemented.");
	}
}

export const WardService = new _WardService();
