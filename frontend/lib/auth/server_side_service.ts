import { cache } from "react";
import "server-only";

import { AuthService } from "./auth_service";
import { createAppUser } from "./user_class";

/**
 * A cached implementation of the get user,
 * it is meant to be used in server components to avoid props drilling
 *
 */
export const getServerUser = cache(async () => {
	const session = await getServerSession(); // reuse the same core cache
	return createAppUser(session); // auto handles null inside method itself
});

export const getServerSession: () => Promise<AuthSession | null> = cache(async () => {
	const { data, error } = await AuthService.getSession();
	if (error) {
		if (error.status === 401) {
			console.log("unauthorized session, maybe you are not logged in");
			return null;
		}
	}
	return data;
});
