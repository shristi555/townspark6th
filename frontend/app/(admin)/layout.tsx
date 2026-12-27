import { getServerUser } from "@auth/server_side_service";
import type { AppUser } from "@auth/user_class";

import { AppLayout } from "@/components/app-layout";

export default async function LoggedLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const user: AppUser = await getServerUser();

	/**
	 * For more better handling, and best security
	 * ensure that this route group is hidden entirely with 404 for non logged users
	 * or non admin users
	 */
	user.ensureAdmin();

	return <AppLayout>{children}</AppLayout>;
}
