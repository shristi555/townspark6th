import { getServerUser } from "@auth/server_side_service";

import { AppLayout } from "@/components/app-layout";

export default async function LoggedLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const user: AppUser = await getServerUser();
	user.requireLoggedIn();

	return <AppLayout contained>{children}</AppLayout>;
}
