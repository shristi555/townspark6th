// import { Footer7 as Footer } from "@/components/footer7";
import { cn } from "@/lib/utils";

import { Navbar } from "./navbar";

interface AppLayoutProps {
	children: React.ReactNode;
	contained?: boolean;
}

/**
 * The main layout for the app
 *
 * ## When to use it ?
 * - Use it in the main layout,
 * - dont use it in the top level layout.tsx, instead use it in the route group level,
 *
 * Use it only when there is need of the Navbar or Footer
 *
 * ## Design rules
 * - no page should be floating in the root,
 *
 * ### Every page must be part of a route group
 *
 * possible route groups are,
 *
 * - guest, only non logged user can access, like the login and signup
 * - public, anyone can access,
 * - admin, only admin user can access,
 * - logged, only logged user can access like dashboard, profile, account settings
 *
 * The use of this component should be in public and logged, groups.
 * `AppLayout` is the single owner of main page width and outer padding (`page-container`);
 * child pages and components should not add nested `max-w-*` or outer horizontal padding
 * unless the UI specifically demands a narrow container.
 *
 * @param param
 * @returns
 */
export function AppLayout({ children, contained = true }: AppLayoutProps) {
	return (
		<>
			<Navbar />
			<div className={cn("w-full flex flex-col justify-between min-h-screen pt-16")}>
				{contained ? (
					<main className="page-container flex-1 py-6 sm:py-8">{children}</main>
				) : (
					<main className="flex-1 w-full min-w-0">{children}</main>
				)}
			</div>
		</>
	);
}
