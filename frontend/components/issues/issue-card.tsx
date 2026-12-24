import { ImageOff, MessageSquare } from "lucide-react";
import Link from "next/link";

import LikeButton from "@/components/action-buttons/issue-like-button";
import { SsrCarousel } from "@/components/carousel/carousel";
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
	const validImages = issue.images.map((img) => img.trim()).filter(Boolean);
	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;
	const createdLabel = new Date(issue.createdAt).toLocaleDateString();

	return (
		<article className="flex h-full flex-col gap-3.5 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) transition-all duration-200 hover:scale-[1.01] sm:p-5 layout-list:hover:scale-100 layout-list:hover:border-primary/40 layout-list:sm:grid layout-list:sm:grid-cols-[18rem_minmax(0,1fr)] layout-list:md:grid-cols-[20rem_minmax(0,1fr)] layout-list:sm:grid-rows-[auto_1fr] layout-list:sm:gap-x-6 layout-list:sm:gap-y-3">
			{/* Zone 1 (~50%): Evidence Image Carousel */}
			<div className="w-full layout-list:sm:col-start-1 layout-list:sm:row-start-1 layout-list:sm:row-span-2">
				{validImages.length > 0 ? (
					<SsrCarousel
						images={validImages}
						alt={issue.name}
						href={`/issues/${issue.id}`}
						sizePreset="card"
						autoPlay={false}
						aspectClassName="h-60 sm:h-64 layout-list:sm:h-full layout-list:sm:min-h-[15rem]"
					/>
				) : (
					<Link
						href={`/issues/${issue.id}`}
						className="flex h-60 w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background text-metadata focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-64 layout-list:sm:h-full layout-list:sm:min-h-[15rem]">
						<ImageOff className="size-7" aria-hidden="true" />
						<span className="text-xs font-medium">No photo attached</span>
					</Link>
				)}
			</div>

			{/* Zone 2 (~10%): Reporter Profile Bar */}
			<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-1">
				<div className="flex min-w-0 items-center gap-2.5">
					<UserAvatar user={issue.reporter} />
					<span className="truncate text-sm font-semibold text-foreground">
						{issue.reporter.name}
					</span>
				</div>
				<span className="shrink-0 text-xs text-muted-foreground">{createdLabel}</span>
			</div>

			{/* Zone 3 (~40%): Bottom Header, Title, Description & Actions */}
			<div className="flex flex-1 flex-col gap-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-2">
				<header className="flex flex-wrap items-center justify-between gap-2">
					<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
						{issue.category.name}
					</span>

					<span
						className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
						{statusStyle.label}
					</span>
				</header>

				<div className="flex flex-1 flex-col gap-1.5">
					<Link
						href={`/issues/${issue.id}`}
						className="focus-visible:outline-none focus-visible:underline">
						<h3 className="line-clamp-2 text-lg font-semibold leading-snug text-foreground transition-colors hover:text-primary">
							{issue.name}
						</h3>
					</Link>
					<p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
						{issue.description}
					</p>
				</div>

				<footer className="mt-auto flex items-center justify-end gap-2 pt-2">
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
				</footer>
			</div>
		</article>
	);
}
