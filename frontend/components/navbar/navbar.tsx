import { getServerUser } from "@auth/server_side_service";
import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";

import { type NavItem, adminMenu, navMenus } from "./nav-configs";
import { NavbarDesktop } from "./navbar-desktop";
import { NavbarMobile } from "./navbar-mobile";

interface NavbarProps {
	hideLinks?: boolean;
}

function filterMenusForAuth(menus: NavItem[], isLoggedIn: boolean): NavItem[] {
	return menus
		.filter((menu) => !(menu.needsLogin && !isLoggedIn))
		.map((menu) =>
			menu.children
				? {
						...menu,
						children: menu.children.filter(
							(child) => !(child.needsLogin && !isLoggedIn),
						),
					}
				: menu,
		);
}

export async function Navbar({ hideLinks = false }: NavbarProps) {
	const user = await getServerUser();
	const isLoggedIn = user.isLoggedIn();

	const filteredMenus = filterMenusForAuth(navMenus, isLoggedIn);

	const professionalLinks: NavItem[] = [];
	if (isLoggedIn) {
		if (user.isAdmin()) professionalLinks.push(adminMenu);
	}

	const proFlatItems = professionalLinks.flatMap((menu) => menu.children ?? []);

	return (
		<>
			<header className="navbar-scroll-glass fixed left-0 right-0 top-0 z-50 h-16 w-full border-b border-foreground/5 bg-background/40 backdrop-blur-2xl">
				<div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
					<div className="mr-4 flex shrink-0 items-center gap-2 sm:gap-4 lg:mr-6">
						{!hideLinks && (
							<NavbarMobile
								navMenus={filteredMenus}
								professionalLinks={professionalLinks}
							/>
						)}

						<Link
							href="/"
							aria-label="Unseen Nepal — Home"
							className="group flex shrink-0 select-none items-center py-1">
							<span className="font-display text-xl font-black tracking-tight transition-transform duration-200 group-hover:scale-[1.02] sm:text-2xl">
								<span className="text-foreground">Town</span>{" "}
								<span className="font-black text-emerald-500 dark:text-emerald-400">
									Spark
								</span>
							</span>
						</Link>
					</div>

					{!hideLinks && (
						<NavbarDesktop navMenus={filteredMenus} proFlatItems={proFlatItems} />
					)}

					<div className="ml-4 flex shrink-0 items-center gap-3 sm:gap-4 lg:ml-6">
						<div
							className="hidden h-6 w-px bg-foreground/10 sm:block"
							aria-hidden="true"
						/>
						<ThemeToggle />
					</div>
				</div>
			</header>
		</>
	);
}

export default Navbar;
