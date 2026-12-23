import { ImageOff, MessageSquare } from "lucide-react";
import Link from "next/link";

import LikeButton from "@/components/action-buttons/issue-like-button";
import { AppImage } from "@/components/image/app-image";
import UserAvatar from "@/components/image/avatar";

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
	pending: {
		label: "Pending",
		className:
			"bg-light-status-pending-bg text-light-on-status-pending-bg dark:bg-dark-status-pending-bg dark:text-dark-on-status-pending-bg",
	},
	in_progress: {
		label: "In Progress",
		className:
			"bg-light-status-progress-bg text-light-on-status-progress-bg dark:bg-dark-status-progress-bg dark:text-dark-on-status-progress-bg",
	},
	resolved: {
		label: "Resolved",
		className:
			"bg-light-status-resolved-bg text-light-on-status-resolved-bg dark:bg-dark-status-resolved-bg dark:text-dark-on-status-resolved-bg",
	},
};

export function IssueCard({ issue }: { issue: Issue }) {
	const coverImage = issue.images[0]?.trim();
	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;
	const createdLabel = new Date(issue.createdAt).toLocaleDateString();

	return (
		<article className="flex h-full flex-col gap-4 rounded-lg border border-light-outline bg-light-surface-container p-4 shadow-[0_4px_16px_-2px_rgba(15,29,46,0.05)] transition-all duration-200 hover:scale-[1.015] dark:border-dark-outline dark:bg-dark-surface-container dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)]">
			{/* Top Metadata Bar */}
			<header className="flex flex-wrap items-center justify-between gap-2">
				<span className="inline-flex items-center rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-primary dark:bg-dark-secondary-container dark:text-dark-primary">
					{issue.category.name}
				</span>

				<span
					className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-xs font-semibold ${statusStyle.className}`}>
					{statusStyle.label}
				</span>
			</header>

			{/* Evidence Image Frame */}
			<Link
				href={`/issues/${issue.id}`}
				className="group relative block aspect-[16/11] overflow-hidden rounded-DEFAULT border border-light-outline bg-light-surface dark:border-dark-outline dark:bg-dark-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
				{coverImage ? (
					<AppImage
						src={coverImage}
						alt={issue.name}
						sizePreset="card"
						className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
					/>
				) : (
					<div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-light-metadata dark:text-dark-metadata">
						<ImageOff className="size-6" aria-hidden="true" />
						<span className="font-label text-xs">No photo attached</span>
					</div>
				)}
			</Link>

			{/* Content Zone */}
			<div className="flex flex-1 flex-col gap-1.5">
				<Link
					href={`/issues/${issue.id}`}
					className="focus-visible:outline-none focus-visible:underline">
					<h3 className="line-clamp-2 font-title text-title-md text-light-on-surface transition-colors hover:text-light-primary dark:text-dark-on-surface dark:hover:text-dark-primary">
						{issue.name}
					</h3>
				</Link>
				<p className="line-clamp-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
					{issue.description}
				</p>
			</div>

			{/* Footer */}
			<footer className="flex flex-wrap items-center justify-between gap-2 border-t border-light-outline pt-3 dark:border-dark-outline">
				<div className="flex min-w-0 items-center gap-2.5">
					<UserAvatar user={issue.reporter} />
					<div className="flex min-w-0 flex-col">
						<span className="truncate font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
							{issue.reporter.name} · {createdLabel}
						</span>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					<div className="inline-flex min-h-[36px] items-center rounded-full border border-light-outline px-3 dark:border-dark-outline">
						<LikeButton
							id={issue.id}
							initialLikes={issue.likesCount}
							isLiked={issue.isLiked}
						/>
					</div>

					<Link
						href={`/issues/${issue.id}#comments`}
						className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-light-outline px-3 font-mono text-mono-sm tabular-nums text-light-on-surface-variant transition-colors hover:bg-light-secondary-container dark:border-dark-outline dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high">
						<MessageSquare className="size-3.5" aria-hidden="true" />
						<span>{issue.commentsCount}</span>
					</Link>
				</div>
			</footer>
		</article>
	);
}
