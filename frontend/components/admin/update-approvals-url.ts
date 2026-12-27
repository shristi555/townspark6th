export const DEFAULT_APPROVAL_REVIEW: ReviewStatus = "pending";
export const DEFAULT_APPROVAL_LIMIT = 20;

export function getEffectiveReview(review: ReviewStatus | null | undefined): ReviewStatus {
	return review ?? DEFAULT_APPROVAL_REVIEW;
}

export function buildAdminApprovalsHref(
	current: AdminUpdateApprovalQuery,
	overrides?: Partial<AdminUpdateApprovalQuery>,
): string {
	const merged: AdminUpdateApprovalQuery = overrides ? { ...current, ...overrides } : current;
	const params = new URLSearchParams();

	const review = getEffectiveReview(merged.review);
	if (review !== DEFAULT_APPROVAL_REVIEW) {
		params.set("review", review);
	}

	const limit = merged.limit > 0 ? merged.limit : DEFAULT_APPROVAL_LIMIT;
	if (limit !== DEFAULT_APPROVAL_LIMIT) {
		params.set("limit", String(limit));
	}

	if (merged.page > 1) {
		params.set("page", String(merged.page));
	}

	const qs = params.toString();
	return qs ? `/admin/update-approvals?${qs}` : "/admin/update-approvals";
}
