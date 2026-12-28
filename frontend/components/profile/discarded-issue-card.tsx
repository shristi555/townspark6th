import { AlertTriangle, ArrowUpRight, Calendar, Trash2 } from "lucide-react";
import Link from "next/link";

import { AppImage } from "@/components/image/app-image";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
	pending: {
		label: "Pending",
		className: "bg-status-pending text-status-pending-foreground",
	},
	in_progress: {
		label: "In Progress",
		className: "bg-status-progress text-status-progress-foreground",
	},
	resolved: {
		label: "Resolved",
		className: "bg-status-resolved text-status-resolved-foreground",
	},
};

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

export interface DiscardedIssueCardProps {
	issue: Issue;
}

export function DiscardedIssueCard({ issue }: DiscardedIssueCardProps) {
	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;
	const createdDate = new Date(issue.createdAt);
	const deletedDate = issue.deletedAt ? new Date(issue.deletedAt) : null;
	const firstImage = issue.images.map((img) => img.trim()).find(Boolean);
	const deleteReason = issue.deleteReason?.trim();

	return (
		<article className="flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) transition-colors hover:border-destructive/40">
			{/* Top Badges Row */}
			<header className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-2">
					<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
						{issue.category.name}
					</span>
					<span
						className={cn(
							"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
							statusStyle.className,
						)}>
						{statusStyle.label}
					</span>
				</div>

				<span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
					<Trash2 className="size-3" aria-hidden="true" />
					<span>Discarded</span>
				</span>
			</header>

			{/* Main Content: Optional Thumbnail + Title & Description */}
			<div className="flex items-start gap-3.5">
				{firstImage && (
					<Link
						href={`/issues/${issue.id}`}
						className="relative size-18 shrink-0 overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
						<AppImage
							src={firstImage}
							alt={issue.name}
							sizePreset="thumbnail"
							className="object-cover opacity-80 transition-opacity hover:opacity-100"
						/>
					</Link>
				)}

				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<Link
						href={`/issues/${issue.id}`}
						className="group inline-flex items-start gap-1 focus-visible:outline-none focus-visible:underline">
						<h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
							{issue.name}
						</h3>
					</Link>
					<p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
						{issue.description}
					</p>
				</div>
			</div>

			{/* Prominent Discard Reason Callout */}
			<div
				role="note"
				aria-label="Discard reason"
				className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
				<AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<div className="flex min-w-0 flex-1 flex-col gap-0.5">
					<span className="text-xs font-semibold uppercase tracking-wide text-destructive/85">
						Discard Reason
					</span>
					<p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-destructive/95">
						{deleteReason || "No reason provided."}
					</p>
				</div>
			</div>

			{/* Footer: Dates & View Details Link */}
			<footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
					<span className="inline-flex items-center gap-1">
						<Calendar className="size-3.5 shrink-0" aria-hidden="true" />
						<time dateTime={createdDate.toISOString()}>
							Reported {DATE_FMT.format(createdDate)}
						</time>
					</span>

					{deletedDate && (
						<span className="inline-flex items-center gap-1 text-destructive/85">
							<Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
							<time dateTime={deletedDate.toISOString()}>
								Discarded {DATE_FMT.format(deletedDate)}
							</time>
						</span>
					)}
				</div>

				<Link
					href={`/issues/${issue.id}`}
					className="inline-flex items-center gap-1 font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:underline">
					<span>Inspect</span>
					<ArrowUpRight className="size-3.5" aria-hidden="true" />
				</Link>
			</footer>
		</article>
	);
}

export default DiscardedIssueCard;
