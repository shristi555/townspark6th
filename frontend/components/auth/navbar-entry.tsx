import { getServerUser } from "@auth/server_side_service";
import Link from "next/link";

import UserAvatar from "../image/avatar";
import { LoginButton } from "./login-button";

export async function AuthNavbarEntry() {
	const user = await getServerUser();

	if (!user.isLoggedIn()) {
		return <LoginButton></LoginButton>;
	}

	return (
		<Link href="/profile">
			<UserAvatar user={user}></UserAvatar>
		</Link>
	);
}
