import {
	AlertCircle,
	ArrowLeft,
	ClipboardCheck,
	LayoutDashboard,
	Shield,
	Tags,
	X,
} from "lucide-react";
import Link from "next/link";

import UserAvatar from "@/components/image/avatar";

export interface AdminSidebarNavProps {
	user: UserSelect;
	drawerToggleId: string;
}

const ADMIN_NAV_ITEMS = [
	{
		href: "/admin",
		label: "Dashboard",
		icon: LayoutDashboard,
	},
	{
		href: "/admin/issues",
		label: "Issues",
		icon: AlertCircle,
	},
	{
		href: "/admin/categories",
		label: "Categories",
		icon: Tags,
	},
	{
		href: "/admin/update-approvals",
		label: "Update Approvals",
		icon: ClipboardCheck,
	},
] as const;

export function AdminSidebarNav({ user, drawerToggleId }: AdminSidebarNavProps) {
	return (
		<div className="flex h-full flex-col">
			{/* Sidebar Brand Header */}
			<div className="flex items-center justify-between gap-2 border-b border-sidebar-border px-4 py-4">
				<Link
					href="/admin"
					className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
					<span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
						<Shield className="size-4" aria-hidden="true" />
					</span>
					<span className="flex min-w-0 flex-col">
						<span className="truncate text-sm font-bold tracking-tight text-sidebar-foreground">
							Townspark Admin
						</span>
						<span className="truncate text-[11px] font-medium text-muted-foreground">
							Moderation Console
						</span>
					</span>
				</Link>

				<label
					htmlFor={drawerToggleId}
					aria-label="Close admin navigation"
					className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:hidden">
					<X className="size-4" aria-hidden="true" />
				</label>
			</div>

			{/* Primary Admin Links */}
			<nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-1 p-3">
				{ADMIN_NAV_ITEMS.map((item) => {
					const Icon = item.icon;
					return (
						<Link
							key={item.href}
							href={item.href}
							className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
							<Icon className="size-4 shrink-0" aria-hidden="true" />
							<span>{item.label}</span>
						</Link>
					);
				})}
			</nav>

			{/* Footer: Public Site Return + Admin User */}
			<div className="flex flex-col gap-3 border-t border-sidebar-border p-3">
				<Link
					href="/"
					className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
					<ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
					<span>Back to Public Site</span>
				</Link>

				<div className="flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-background/60 px-2.5 py-2">
					<UserAvatar user={user} width={34} height={34} />
					<div className="flex min-w-0 flex-col">
						<span className="truncate text-xs font-semibold text-sidebar-foreground">
							{user.name}
						</span>
						<span className="truncate text-[11px] text-muted-foreground">
							{user.email}
						</span>
					</div>
				</div>
			</div>
		</div>
	);
}
