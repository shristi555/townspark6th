export const DEFAULT_ADMIN_CATEGORIES_LIMIT = 20;
export const DEFAULT_ADMIN_CATEGORY_ISSUES_LIMIT = 20;

export interface AdminCategoriesQuery {
	page: number;
	limit: number;
}

export interface AdminCategoryIssuesQuery {
	page: number;
	limit: number;
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value;
}

function parsePaginationParams(
	searchParams: Record<string, string | string[] | undefined>,
	defaultLimit: number,
): { page: number; limit: number } {
	const rawPage = Number(getSingleParam(searchParams.page));
	const page =
		Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(1_000_000_000, Math.trunc(rawPage)) : 1;

	const rawLimit = Number(getSingleParam(searchParams.limit));
	const limit =
		Number.isFinite(rawLimit) && rawLimit >= 1
			? Math.min(100, Math.trunc(rawLimit))
			: defaultLimit;

	return { page, limit };
}

export function parseAdminCategoriesQuery(
	searchParams: Record<string, string | string[] | undefined>,
): AdminCategoriesQuery {
	return parsePaginationParams(searchParams, DEFAULT_ADMIN_CATEGORIES_LIMIT);
}

export function buildAdminCategoriesHref(
	current: AdminCategoriesQuery,
	overrides?: Partial<AdminCategoriesQuery>,
): string {
	const merged: AdminCategoriesQuery = overrides ? { ...current, ...overrides } : current;
	const params = new URLSearchParams();

	const limit = merged.limit > 0 ? merged.limit : DEFAULT_ADMIN_CATEGORIES_LIMIT;
	if (limit !== DEFAULT_ADMIN_CATEGORIES_LIMIT) {
		params.set("limit", String(limit));
	}

	if (merged.page > 1) {
		params.set("page", String(merged.page));
	}

	const qs = params.toString();
	return qs ? `/admin/categories?${qs}` : "/admin/categories";
}

export function parseAdminCategoryIssuesQuery(
	searchParams: Record<string, string | string[] | undefined>,
): AdminCategoryIssuesQuery {
	return parsePaginationParams(searchParams, DEFAULT_ADMIN_CATEGORY_ISSUES_LIMIT);
}

export function buildAdminCategoryIssuesHref(
	categoryId: string,
	current: AdminCategoryIssuesQuery,
	overrides?: Partial<AdminCategoryIssuesQuery>,
): string {
	const merged: AdminCategoryIssuesQuery = overrides ? { ...current, ...overrides } : current;
	const params = new URLSearchParams();

	const limit = merged.limit > 0 ? merged.limit : DEFAULT_ADMIN_CATEGORY_ISSUES_LIMIT;
	if (limit !== DEFAULT_ADMIN_CATEGORY_ISSUES_LIMIT) {
		params.set("limit", String(limit));
	}

	if (merged.page > 1) {
		params.set("page", String(merged.page));
	}

	const qs = params.toString();
	return qs ? `/admin/categories/${categoryId}?${qs}` : `/admin/categories/${categoryId}`;
}
