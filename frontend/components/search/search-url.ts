export interface FilterDefaults {
	searchField?: EnumValue;
	SortField?: EnumValue;
	orderByDirection?: SortDirection;
	limit?: number;
}

const DEFAULT_LIMIT = 20;

export function toFilterString(value: EnumValue | null | undefined): string {
	return value === null || value === undefined ? "" : String(value);
}

function setOrDelete(
	params: URLSearchParams,
	key: string,
	value: EnumValue | null | undefined,
	defaultValue?: EnumValue,
) {
	const trimmed = toFilterString(value).trim();
	const defaultStr = defaultValue === undefined ? undefined : toFilterString(defaultValue).trim();
	if (!trimmed || trimmed === defaultStr) {
		params.delete(key);
	} else {
		params.set(key, trimmed);
	}
}

/** Server & Link helper: builds a canonical href from `BaseSearchFilter`. */
export function buildSearchHref(
	basePath: string,
	currentFilters: BaseSearchFilter,
	overrides?: Partial<BaseSearchFilter>,
	defaults?: FilterDefaults,
): string {
	const merged: BaseSearchFilter = overrides
		? { ...currentFilters, ...overrides }
		: currentFilters;
	const params = new URLSearchParams();

	setOrDelete(params, "searchQuery", merged.searchQuery);
	setOrDelete(params, "searchField", merged.searchField, defaults?.searchField);
	setOrDelete(params, "SortField", merged.SortField, defaults?.SortField);
	setOrDelete(params, "orderByDirection", merged.orderByDirection, defaults?.orderByDirection);

	const defaultLimit = defaults?.limit ?? DEFAULT_LIMIT;
	if (merged.limit > 0 && merged.limit !== defaultLimit) {
		params.set("limit", String(merged.limit));
	}
	if (merged.page > 1) {
		params.set("page", String(merged.page));
	}

	const qs = params.toString();
	if (!qs) return basePath || "?";
	return `${basePath}?${qs}`;
}

/** Client helper: patches current URL params and resets pagination. Returns `null` if unchanged. */
export function buildNextSearchUrl(
	pathname: string,
	currentQueryString: string,
	updates: Partial<BaseSearchFilter>,
	defaults?: FilterDefaults,
): string | null {
	const params = new URLSearchParams(currentQueryString);
	params.delete("page");

	if ("searchQuery" in updates) {
		setOrDelete(params, "searchQuery", updates.searchQuery);
	}
	if ("searchField" in updates) {
		setOrDelete(params, "searchField", updates.searchField, defaults?.searchField);
	}
	if ("SortField" in updates) {
		setOrDelete(params, "SortField", updates.SortField, defaults?.SortField);
	}
	if ("orderByDirection" in updates) {
		setOrDelete(
			params,
			"orderByDirection",
			updates.orderByDirection,
			defaults?.orderByDirection,
		);
	}
	if ("limit" in updates) {
		const defaultLimit = defaults?.limit ?? DEFAULT_LIMIT;
		if (!updates.limit || updates.limit === defaultLimit) {
			params.delete("limit");
		} else {
			params.set("limit", String(updates.limit));
		}
	}

	const next = params.toString();
	if (next === currentQueryString) return null;
	return next ? `${pathname}?${next}` : pathname;
}
