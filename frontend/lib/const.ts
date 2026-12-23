import { zSortDirection } from "@api/generated/zod.gen";
import type zod from "zod";

export const CDN_URL = process.env.NEXT_PUBLIC_CDN_URL!;

export const DEFAULT_CURRENCY_SYMBOL = "Npr";

export const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL!;

export const API_URL = (
	process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL!
).replace(/\/+$/, "");

export const BACKEND_URL = API_URL;

export const sortDirectionOptions = zSortDirection.unwrap().options;
export type SortDirection = zod.infer<typeof zSortDirection>;

export const emptySearchData = {
	meta: {
		page: 1,
		limit: 1,
		totalPages: 1,
		totalItems: 1,
		hasPreviousPage: false,
		hasNextPage: false,
	},
	data: [],
};

export const AppName = "Townspark";

export const DefaultRedirects = {
	afterLogin: "/",
	afterSignup: "/verify-email",
	afterVerified: "/",
};
