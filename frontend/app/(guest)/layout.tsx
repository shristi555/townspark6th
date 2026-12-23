import { getServerUser } from "@auth/server_side_service";
import { DefaultRedirects } from "@consts";
import Link from "next/link";
import { redirect } from "next/navigation";

import "../globals.css";

export default async function RootLayout({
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
				<div className="flex flex-col gap-4 p-6 md:p-10">
					<div className="flex justify-center gap-2 md:justify-start">
						<Link
							href="/"
							className="flex items-center group font-display font-black tracking-tight text-xl sm:text-2xl">
							<span className="text-foreground">Town</span>{" "}
							<span className="text-emerald-500 dark:text-emerald-400 font-black ml-1.5">
								Spark
							</span>
						</Link>
					</div>
					<div className="flex flex-1 items-center justify-center py-8">
						<div className="w-full max-w-2xl">{children}</div>
					</div>
				</div>
			</div>
		</>
	);
}
