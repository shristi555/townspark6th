import { ImageOff, MessageSquare } from "lucide-react";
import Link from "next/link";

import LikeButton from "@/components/action-buttons/issue-like-button";
import { AppImage } from "@/components/image/app-image";
import UserAvatar from "@/components/image/avatar";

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

export function IssueCard({ issue }: { issue: Issue }) {
	const coverImage = issue.images[0]?.trim();
	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;
	const createdLabel = new Date(issue.createdAt).toLocaleDateString();

	return (
		<article className="flex h-full min-h-125 flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) transition-all duration-200 hover:scale-[1.015] layout-list:hover:scale-100 layout-list:hover:border-primary/40 layout-list:sm:grid layout-list:sm:grid-cols-[14rem_minmax(0,1fr)] layout-list:md:grid-cols-[16rem_minmax(0,1fr)] layout-list:sm:grid-rows-[auto_1fr_auto] layout-list:sm:items-start layout-list:sm:gap-x-5 layout-list:sm:gap-y-2.5">
			{/* Evidence Image Frame */}
			<Link
				href={`/issues/${issue.id}`}
				className="group relative block aspect-[16/11] overflow-hidden rounded-lg border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring layout-list:sm:col-start-1 layout-list:sm:row-start-1 layout-list:sm:row-span-3 layout-list:sm:aspect-auto layout-list:sm:h-full layout-list:sm:min-h-[10rem]">
				{coverImage ? (
					<AppImage
						src={coverImage}
						alt={issue.name}
						sizePreset="card"
						className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
					/>
				) : (
					<div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-metadata">
						<ImageOff className="size-6" aria-hidden="true" />
						<span className="text-xs font-medium">No photo attached</span>
					</div>
				)}
			</Link>

			{/* Content Zone */}
			<div className="flex flex-1 flex-col gap-1.5 layout-list:sm:col-start-2 layout-list:sm:row-start-2">
				<Link
					href={`/issues/${issue.id}`}
					className="focus-visible:outline-none focus-visible:underline">
					<h3 className="line-clamp-2 text-base font-semibold text-foreground transition-colors hover:text-primary">
						{issue.name}
					</h3>
				</Link>
				<p className="line-clamp-2 text-sm text-muted-foreground">{issue.description}</p>
			</div>

			<header className="flex flex-wrap items-center justify-between gap-2 layout-list:sm:col-start-2 layout-list:sm:row-start-1">
				<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
					{issue.category.name}
				</span>

				<span
					className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
					{statusStyle.label}
				</span>
			</header>

			{/* Footer */}
			<footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 layout-list:sm:col-start-2 layout-list:sm:row-start-3 layout-list:sm:pt-2.5">
				<div className="flex min-w-0 items-center gap-2.5">
					<UserAvatar user={issue.reporter} />
					<div className="flex min-w-0 flex-col">
						<span className="truncate text-xs font-semibold text-foreground">
							{issue.reporter.name} · {createdLabel}
						</span>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					<div className="inline-flex min-h-[36px] items-center rounded-full border border-border px-3">
						<LikeButton
							id={issue.id}
							initialLikes={issue.likesCount}
							isLiked={issue.isLiked}
						/>
					</div>

					<Link
						href={`/issues/${issue.id}#comments`}
						className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border px-3 font-mono text-xs font-medium tabular-nums text-muted-foreground transition-colors hover:bg-secondary">
						<MessageSquare className="size-3.5" aria-hidden="true" />
						<span>{issue.commentsCount}</span>
					</Link>
				</div>
			</footer>
		</article>
	);
}
