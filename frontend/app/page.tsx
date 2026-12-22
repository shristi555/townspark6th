import { getServerUser } from "@auth/server_side_service";

import { LoginButton } from "@/components/auth";
import { UserAvatar } from "@/components/image/avatar";

export default async function Home() {
	const user = await getServerUser();

	if (user.isLoggedIn()) {
		return (
			<>
				Welcome to the Townspark
				<div>Name: {user.name}</div>
				<UserAvatar user={user}></UserAvatar>
			</>
		);
	}

	return (
		<>
			<h1>You are not logged in</h1>
			<LoginButton></LoginButton>
		</>
	);
}
