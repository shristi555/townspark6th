import { getServerUser } from "@/lib/auth/fetch";
import type { AppUser } from "@/lib/auth/user_class";

import { LoginButton } from "./login-button";
import { UserDropdown } from "./user-dropdown-shell";

interface AuthEntryActionProps {
	user?: AppUser;
}

export async function AuthEntryAction({ user }: AuthEntryActionProps) {
	const currentUser = user ?? (await getServerUser());

	if (!currentUser.isLoggedIn()) {
		return <LoginButton />;
	}

	return <UserDropdown user={currentUser} />;
}
