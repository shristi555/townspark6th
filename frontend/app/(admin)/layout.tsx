import { getServerUser } from "@auth/server_side_service";
import type { AppUser } from "@auth/user_class";

import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const user: AppUser = await getServerUser();

	user.ensureAdmin({
		loginRedirect: "/login",
		forbiddenRedirect: "/",
	});

	return <AdminShell user={user.user}>{children}</AdminShell>;
}
