import { Menu } from "lucide-react";
import Link from "next/link";

import { AdminSidebarNav } from "./admin-sidebar-nav";

const DRAWER_TOGGLE_ID = "admin-drawer-toggle";

export interface AdminShellProps {
	user: UserSelect;
	children: React.ReactNode;
}

export function AdminShell({ user, children }: AdminShellProps) {
	return (
		<div className="group/admin-shell min-h-screen bg-background text-foreground md:flex">
			{/* CSS-only mobile drawer toggle */}
			<input
				id={DRAWER_TOGGLE_ID}
				type="checkbox"
				className="peer sr-only md:hidden"
				aria-label="Toggle admin navigation"
			/>

			{/* Mobile backdrop overlay */}
			<label
				htmlFor={DRAWER_TOGGLE_ID}
				aria-label="Close admin navigation"
				className="fixed inset-0 z-40 hidden cursor-default bg-black/50 backdrop-blur-xs peer-checked:block md:hidden"
			/>

			{/* Sidebar (off-canvas drawer on mobile, sticky rail on desktop) */}
			<aside
				aria-label="Admin sidebar"
				className="fixed inset-y-0 left-0 z-50 flex w-72 -translate-x-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-out peer-checked:translate-x-0 md:sticky md:top-0 md:z-auto md:h-screen md:w-64 md:shrink-0 md:translate-x-0">
				<AdminSidebarNav user={user} drawerToggleId={DRAWER_TOGGLE_ID} />
			</aside>

			{/* Main Content Column */}
			<div className="flex min-w-0 flex-1 flex-col">
				{/* Mobile Admin Header Bar (not public Navbar) */}
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card px-4 md:hidden">
					<div className="flex min-w-0 items-center gap-2.5">
						<label
							htmlFor={DRAWER_TOGGLE_ID}
							aria-label="Open admin navigation"
							className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted group-has-[#admin-drawer-toggle:focus-visible]/admin-shell:ring-2 group-has-[#admin-drawer-toggle:focus-visible]/admin-shell:ring-ring">
							<Menu className="size-5" aria-hidden="true" />
						</label>
						<span className="truncate text-sm font-bold tracking-tight text-foreground">
							Townspark Admin
						</span>
					</div>

					<Link
						href="/"
						className="inline-flex h-8 shrink-0 items-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
						Exit
					</Link>
				</header>

				<main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
					<div className="mx-auto w-full max-w-6xl">{children}</div>
				</main>
			</div>
		</div>
	);
}
