export type AdminIssuesView = "active" | "deleted";

export const DEFAULT_ADMIN_ISSUES_VIEW: AdminIssuesView = "active";
export const DEFAULT_ADMIN_ISSUES_LIMIT = 20;

export const ADMIN_ISSUE_STATUS_OPTIONS: readonly IssueStatus[] = [
	"pending",
	"in_progress",
	"resolved",
] as const;

export interface AdminIssuesQuery {
	view: AdminIssuesView;
	status?: IssueStatus;
	page: number;
	limit: number;
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value;
}

function isIssueStatus(value: string | undefined): value is IssueStatus {
	return value === "pending" || value === "in_progress" || value === "resolved";
}

export function parseAdminIssuesQuery(
	searchParams: Record<string, string | string[] | undefined>,
): AdminIssuesQuery {
	const rawView = getSingleParam(searchParams.view);
	const view: AdminIssuesView = rawView === "deleted" ? "deleted" : DEFAULT_ADMIN_ISSUES_VIEW;

	const rawStatus = getSingleParam(searchParams.status);
	const status = view === "active" && isIssueStatus(rawStatus) ? rawStatus : undefined;

	const rawPage = Number(getSingleParam(searchParams.page));
	const page =
		Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(1_000_000_000, Math.trunc(rawPage)) : 1;

	const rawLimit = Number(getSingleParam(searchParams.limit));
	const limit =
		Number.isFinite(rawLimit) && rawLimit >= 1
			? Math.min(100, Math.trunc(rawLimit))
			: DEFAULT_ADMIN_ISSUES_LIMIT;

	return {
		view,
		status,
		page,
		limit,
	};
}

export function buildAdminIssuesHref(
	current: AdminIssuesQuery,
	overrides?: Partial<AdminIssuesQuery>,
): string {
	const merged: AdminIssuesQuery = overrides ? { ...current, ...overrides } : current;
	const params = new URLSearchParams();

	if (merged.view !== DEFAULT_ADMIN_ISSUES_VIEW) {
		params.set("view", merged.view);
	}

	if (merged.view === "active" && merged.status) {
		params.set("status", merged.status);
	}

	const limit = merged.limit > 0 ? merged.limit : DEFAULT_ADMIN_ISSUES_LIMIT;
	if (limit !== DEFAULT_ADMIN_ISSUES_LIMIT) {
		params.set("limit", String(limit));
	}

	if (merged.page > 1) {
		params.set("page", String(merged.page));
	}

	const qs = params.toString();
	return qs ? `/admin/issues?${qs}` : "/admin/issues";
}
