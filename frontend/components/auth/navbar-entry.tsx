import { getServerUser } from "@auth/server_side_service";

import { LoginButton } from "./login-button";
import { UserNavMenu } from "./user-nav-menu";

export async function AuthNavbarEntry() {
	const user = await getServerUser();

	if (!user.isLoggedIn() || !user.user) {
		return <LoginButton />;
	}

	return (
		<UserNavMenu
			user={{
				id: user.user.id,
				name: user.user.name,
				image: user.user.image,
				email: user.user.email,
			}}
		/>
	);
}
