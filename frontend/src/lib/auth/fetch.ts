import { cache } from "react";

import { AuthService } from "./auth_service";
import type { AppUser } from "./user_class";
import { createAppUser } from "./user_class";

export const getServerUser: () => Promise<AppUser> = cache(async () => {
	const { data, error } = await AuthService.getSession();
	if (error) {
		if (error.status === 401) {
			console.log("unauthorized user, maybe you are not logged in");
			return createAppUser(null);
		}

		console.log(`Error fetching the session
STATUS: ${error.status}
Message: ${error.value.message}
Validation errors: ${JSON.stringify(error.value.validationErrors)}
			`);
	}
	return createAppUser(data);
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
