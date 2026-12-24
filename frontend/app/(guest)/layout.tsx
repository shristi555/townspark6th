import { getServerUser } from "@auth/server_side_service";
import { DefaultRedirects } from "@consts";
import AppLogo from "@icons/app-logo";
import { redirect } from "next/navigation";

export default async function GuestLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const user = await getServerUser();

	if (user.isLoggedIn()) {
		console.error(`You are already logged in`);
		redirect(DefaultRedirects.afterLogin);
	}

	return (
		<>
			<div className="grid min-h-svh lg:grid-cols-1">
				<div className="flex flex-col gap-4  md:p-10">
					<AppLogo />
					<div className="flex flex-1 items-center justify-center py-8">
						<div className="w-full max-w-2xl">{children}</div>
					</div>
				</div>
			</div>
		</>
	);
}
