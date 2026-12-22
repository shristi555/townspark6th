import { pgEnum } from "@orm/core";

import { possibleUserRoles } from "@/auth/user_class";

import { possibleIssueStatuses, possibleReviewStatuses } from "../../typebox_schemas/enums";

/**
 * All values come from `typebox_schemas/enums.ts`, the single source of truth.
 * Never hardcode enum values here.
 */

/** Same user table for everyone; `admin` is also the municipal officer. */
export const userRoleEnum = pgEnum("user_role", possibleUserRoles);

export const issueStatusEnum = pgEnum("issue_status", possibleIssueStatuses);

/** Updates by owner/admin are `approved` right away; other users' requests start `pending`. */
export const updateReviewEnum = pgEnum("update_review", possibleReviewStatuses);
