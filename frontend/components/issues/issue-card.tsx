import { MessageSquare, ThumbsUp } from "lucide-react";
import Link from "next/link";

import { AppImage } from "../image/app-image";
import UserAvatar from "../image/avatar";

export function IssueCard({ issue }: { issue: Issue }) {
	const isLiked = true;
	return (
		<article className="h-full p-4 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline shadow-[0_4px_16px_-2px_rgba(15,29,46,0.05)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-4 transition-colors transition-transform duration-200 hover:scale-[1.025]">
			{/* Top Metadata Bar
			<header className="flex items-center justify-between gap-2 flex-wrap">
				<div className="flex items-center gap-2 min-w-0">
					<span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-label-sm font-label text-light-primary dark:text-dark-primary">
						<span>{issue.category.name}</span>
					</span>
					<span
						aria-hidden="true"
						className="text-light-metadata dark:text-dark-metadata text-xs">
						·
					</span>
					<span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
						{issue.municipality.name}, {"500m"}
					</span>
				</div>
			</header> */}

			{/* Evidence Image Frame (16:10) */}
			<Link
				href={`/issues/${issue.id}`}
				className="group relative block rounded-DEFAULT overflow-hidden border border-light-outline dark:border-dark-outline aspect-[16/15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
				<AppImage
					src={"/images/issue-park.jpg"}
					isAsset={true}
					alt={issue.name}
					sizePreset="card"
					className="w-full h-full object-cover transition-transform duration-200 ease-out "
				/>
			</Link>

			{/* Content Zone */}
			<div className="flex-1 flex flex-col gap-1.5">
				<Link
					href={`/issues/${issue.id}`}
					className="focus-visible:outline-none focus-visible:underline">
					<h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-clamp-2 hover:text-light-primary dark:hover:text-dark-primary transition-colors">
						{issue.name}
					</h3>
				</Link>
				<p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
					{issue.description}
				</p>
			</div>

			{/* Footer */}
			<footer className="pt-3 border-t border-light-outline dark:border-dark-outline flex items-center justify-between gap-2 flex-wrap">
				<div className="flex items-center gap-2.5 min-w-0">
					<UserAvatar user={issue.reporter}></UserAvatar>
					<div className="flex flex-col min-w-0">
						<span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
							{issue.reporter.name} · {issue.createdAt.toLocaleDateString()}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-1.5 shrink-0">
					<button
						type="button"

						aria-pressed={isLiked}
						className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full border font-mono text-mono-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
							isLiked
								? "bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary"
								: "border-light-outline dark:border-dark-outline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high"
						}`}>
						<ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
						<span>{issue.likesCount}</span>
					</button>

					<Link
						href={`/issues/${issue.id}#comments`}
						className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full border border-light-outline dark:border-dark-outline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high font-mono text-mono-sm tabular-nums transition-colors">
						<MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
						<span>{issue.commentsCount}</span>
					</Link>
				</div>
			</footer>
		</article>
	);
}
