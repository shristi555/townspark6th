import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export interface AdminStatCardProps {
	label: string;
	value: number;
	icon: React.ReactNode;
	description?: string;
	href?: string;
	linkLabel?: string;
	iconClassName?: string;
}

export function AdminStatCard({
	label,
	value,
	icon,
	description,
	href,
	linkLabel,
	iconClassName,
}: AdminStatCardProps) {
	const cardBody = (
		<>
			<div className="flex items-start justify-between gap-4">
				<div className="flex min-w-0 flex-col gap-1">
					<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						{label}
					</span>
					<span className="font-mono text-3xl font-bold tabular-nums text-foreground">
						{value}
					</span>
				</div>
				<div
					className={cn(
						"flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground",
						iconClassName,
					)}>
					{icon}
				</div>
			</div>

			{(description || linkLabel) && (
				<div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
					{description && <span>{description}</span>}
					{linkLabel && (
						<span className="inline-flex items-center gap-1 font-semibold text-primary">
							<span>{linkLabel}</span>
							<ArrowRight className="size-3.5" aria-hidden="true" />
						</span>
					)}
				</div>
			)}
		</>
	);

	if (href) {
		return (
			<Link
				href={href}
				className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				{cardBody}
			</Link>
		);
	}

	return (
		<div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			{cardBody}
		</div>
	);
}
