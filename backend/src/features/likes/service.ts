import type {
	IssueLikeSearchFilter,
	IssueLikeSearchResult,
	IssueLikeStatus,
	IssueLikeToggleResponse,
} from "@schemas/issue_like_models";

import type { AppUser, AuthUser } from "@/auth/user_class";

import type { SqlQuery } from "../base_service";

/**
 * Service for managing issue likes (`issue_likes` uses a composite PK `(issueId, userId)`
 * and does not have `id`/`updatedAt` or update/media semantics, so it does not extend `BaseService`).
 */
class _IssueLikeService {
	toggle(_issueId: string, _user: AppUser): Promise<IssueLikeToggleResponse> {
		throw new Error("Method not implemented.");
	}

	like(_issueId: string, _user: AppUser): Promise<IssueLikeToggleResponse> {
		throw new Error("Method not implemented.");
	}

	unlike(_issueId: string, _user: AppUser): Promise<IssueLikeToggleResponse> {
		throw new Error("Method not implemented.");
	}

	getStatus(_issueId: string, _user: AppUser): Promise<IssueLikeStatus> {
		throw new Error("Method not implemented.");
	}

	searchByIssue(
		_issueId: string,
		_filters: IssueLikeSearchFilter,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueLikeSearchResult> {
		throw new Error("Method not implemented.");
	}
}

export const IssueLikeService = new _IssueLikeService();
