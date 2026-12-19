import { pgEnum } from "@orm/core";

/** Same user table for everyone; `admin` is also the municipal officer. */
export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);

export const issueStatusEnum = pgEnum("issue_status", ["open", "in_progress", "resolved"]);

/** Updates by owner/admin are `approved` right away; other users' requests start `pending`. */
export const updateReviewEnum = pgEnum("update_review", ["pending", "approved", "rejected"]);
