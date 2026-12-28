import { FileText, Trash2 } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type ProfileIssuesTab = "active" | "discarded";

export interface ProfileIssuesTabsProps {
	activeTab: ProfileIssuesTab;
	activeCount: number;
	discardedCount: number;
}

const TABS: ReadonlyArray<{
	id: ProfileIssuesTab;
	label: string;
	href: string;
}> = [
	{
		id: "active",
		label: "Reported Issues",
		href: "/profile",
	},
	{
		id: "discarded",
		label: "Discarded Issues",
		href: "/profile?tab=discarded",
	},
];

export function ProfileIssuesTabs({
	activeTab,
	activeCount,
	discardedCount,
}: ProfileIssuesTabsProps) {
	const counts: Record<ProfileIssuesTab, number> = {
		active: activeCount,
		discarded: discardedCount,
	};

	return (
		<nav
			aria-label="Profile issues tabs"
			className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-1.5 shadow-(--shadow-card)">
			{TABS.map((tab) => {
				const isActive = activeTab === tab.id;
				const count = counts[tab.id];
				const Icon = tab.id === "active" ? FileText : Trash2;

				return (
					<Link
						key={tab.id}
						href={tab.href}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex-initial",
							isActive
								? "bg-primary text-primary-foreground shadow-xs"
								: "text-muted-foreground hover:bg-secondary hover:text-foreground",
						)}>
						<Icon className="size-4 shrink-0" aria-hidden="true" />
						<span>{tab.label}</span>
						<span
							className={cn(
								"rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
								isActive
									? "bg-primary-foreground/20 text-primary-foreground"
									: tab.id === "discarded" && count > 0
										? "bg-destructive/15 text-destructive"
										: "bg-secondary text-secondary-foreground",
							)}>
							{count}
						</span>
					</Link>
				);
			})}
		</nav>
	);
}

export default ProfileIssuesTabs;
