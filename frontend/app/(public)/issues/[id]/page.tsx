import { getServerUser } from "@auth/server_side_service";
import {
	AlertTriangle,
	ArrowLeft,
	Calendar,
	ClipboardPenLine,
	ImageOff,
	LogIn,
	MessageSquare,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import LikeButton from "@/components/action-buttons/issue-like-button";
import { CommentForm } from "@/components/comments/comment-form";
import { CommentThread } from "@/components/comments/comment-thread";
import { formatRelativeTime } from "@/components/comments/comment-types";
import UserAvatar from "@/components/image/avatar";
import ImageGallery from "@/components/image/image-gallery";
import { DeleteIssueDialogButton } from "@/components/issues/delete-issue-dialog-button";
import { ProgressTimeline, type TimelineEntry } from "@/components/issues/progress-timeline";
import { MapViewOnly } from "@/components/map/map-only-view";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchPlaceName } from "@/lib/services/geocode-service";
import { fetchIssueById } from "@/lib/services/issue-service";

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

const FULL_DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

interface IssueDetailsPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: IssueDetailsPageProps): Promise<Metadata> {
	const { id } = await params;
	const issue = await fetchIssueById(id);

	return {
		title: `${issue.name} — Townspark`,
		description: issue.description.slice(0, 160),
	};
}

async function IssueLocationCard({ location }: { location: LatLong }) {
	const placeName = await fetchPlaceName(location);

	return (
		<div className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<MapViewOnly latLng={location} placeName={placeName} heading="Exact Location" />
		</div>
	);
}

function MapCardSkeleton() {
	return (
		<div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<Skeleton className="h-5 w-32" />
			<Skeleton className="aspect-[16/10] w-full rounded-xl" />
			<div className="flex flex-col gap-1.5 pt-0.5">
				<Skeleton className="h-4 w-3/4" />
				<Skeleton className="h-3.5 w-1/2" />
			</div>
		</div>
	);
}

export default async function IssueDetailsPage({ params }: IssueDetailsPageProps) {
	const { id } = await params;
	const [issue, user] = await Promise.all([fetchIssueById(id), getServerUser()]);

	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;
	const createdDate = new Date(issue.createdAt);
	const deletedDate = issue.deletedAt ? new Date(issue.deletedAt) : null;
	const canDelete = !issue.isDeleted && (user.isAdmin() || user.id === issue.reporterId);
	const validImages = issue.images.map((img) => img.trim()).filter(Boolean);

	const timelineEntries: TimelineEntry[] = issue.updates
		.filter((update) => update.review === "approved")
		.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
		.map((update) => ({
			id: update.id,
			date: update.createdAt,
			title: update.title,
			description: update.description,
			badge: STATUS_STYLES[update.newStatus]?.label,
			images: update.proofImages?.map((img) => img.trim()).filter(Boolean),
		}));

	const topLevelComments = issue.comments.filter((comment) => !comment.parentId);

	return (
		<div className="flex flex-col gap-6">
			{/* Top Back Navigation (0 KB JS) */}
			<nav aria-label="Breadcrumb">
				<Link
					href="/"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Issue Feed</span>
				</Link>
			</nav>

			{issue.isDeleted && (
				<section
					role="status"
					aria-label="Deleted issue notice"
					className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive shadow-(--shadow-card) sm:p-5">
					<AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
					<div className="flex min-w-0 flex-1 flex-col gap-1">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="text-sm font-bold tracking-tight">
								Discarded / Deleted Issue
							</h2>
							{deletedDate && (
								<time
									dateTime={deletedDate.toISOString()}
									className="font-mono text-xs font-medium text-destructive/80">
									Deleted on {FULL_DATE_FMT.format(deletedDate)}
								</time>
							)}
						</div>
						{issue.deleteReason && (
							<p className="whitespace-pre-wrap break-words text-sm text-destructive/90">
								<span className="font-semibold">Reason:</span> {issue.deleteReason}
							</p>
						)}
					</div>
				</section>
			)}

			{/* 2-Column Responsive Layout */}
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
				{/* Main Column */}
				<div className="flex min-w-0 flex-col gap-6">
					{/* Issue Header */}
					<header className="flex flex-col gap-3">
						<div className="flex flex-wrap items-center gap-2">
							<span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
								{issue.category.name}
							</span>
							<span
								className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.className}`}>
								{statusStyle.label}
							</span>
							<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
								<Calendar className="size-3.5" aria-hidden="true" />
								<time dateTime={createdDate.toISOString()}>
									{FULL_DATE_FMT.format(createdDate)}
								</time>
							</span>
						</div>

						<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							{issue.name}
						</h1>
					</header>

					{/* Media Gallery (0 KB JS: single AppImage or InlineGallery) */}
					{validImages.length > 0 ? (
						<ImageGallery
							additionalImages={validImages.slice(1)}
							featuredImage={validImages[0]!}
						/>
					) : (
						<div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card text-metadata">
							<ImageOff className="size-8" aria-hidden="true" />
							<span className="text-sm font-medium">No photos attached</span>
						</div>
					)}

					{/* Issue Description */}
					<section
						aria-labelledby="issue-description-heading"
						className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<h2
							id="issue-description-heading"
							className="mb-3 text-base font-semibold text-foreground">
							About this Issue
						</h2>
						<p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground/90">
							{issue.description}
						</p>
					</section>

					{/* Approved Progress Timeline (0 KB JS; returns null when empty) */}
					<ProgressTimeline
						entries={timelineEntries}
						exclusiveGroupName={`issue-${issue.id}-timeline`}
					/>

					{/* Discussion & Comments Section */}
					<section
						id="comments"
						aria-labelledby="issue-comments-heading"
						className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<header className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<MessageSquare className="size-5 text-primary" aria-hidden="true" />
								<h2
									id="issue-comments-heading"
									className="text-lg font-semibold tracking-tight text-foreground">
									Discussion
								</h2>
								<span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-secondary-foreground">
									{issue.commentsCount}
								</span>
							</div>
						</header>

						{/* Comment Composer (Client Island only when logged in; 0 KB JS for guests) */}
						{user.isLoggedIn() ? (
							<CommentForm issueId={issue.id} />
						) : (
							<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
								<p className="text-sm text-muted-foreground">
									Sign in to post a comment or reply to this discussion.
								</p>
								<Link
									href="/login"
									className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
									<LogIn className="size-3.5" aria-hidden="true" />
									<span>Sign in</span>
								</Link>
							</div>
						)}

						<div className="border-t border-border/70 pt-5">
							{topLevelComments.length > 0 ? (
								<CommentThread
									comments={topLevelComments}
									currentUserId={user.id ?? null}
								/>
							) : (
								<p className="py-4 text-center text-sm text-muted-foreground">
									No comments yet. Be the first to share an update or question.
								</p>
							)}
						</div>
					</section>
				</div>

				{/* Sticky Right Sidebar */}
				<aside className="flex flex-col gap-5 lg:sticky lg:top-24">
					{/* Status & Quick Actions Card */}
					<section
						aria-label="Issue summary and actions"
						className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-center justify-between gap-2">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Status
							</span>
							<span
								className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
								{statusStyle.label}
							</span>
						</div>

						<div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Category
							</span>
							<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
								{issue.category.name}
							</span>
						</div>

						<div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Reported
							</span>
							<time
								dateTime={createdDate.toISOString()}
								title={FULL_DATE_FMT.format(createdDate)}
								className="font-mono text-xs font-medium text-foreground">
								{formatRelativeTime(createdDate)}
							</time>
						</div>

						<div className="flex items-center gap-2 border-t border-border/70 pt-4">
							<div className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-full border border-border px-3">
								<LikeButton
									id={issue.id}
									initialLikes={issue.likesCount}
									isLiked={issue.isLiked}
								/>
							</div>

							<Link
								href="#comments"
								className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-3 font-mono text-xs font-semibold tabular-nums text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
								<MessageSquare className="size-4" aria-hidden="true" />
								<span>{issue.commentsCount}</span>
							</Link>
						</div>

						{canDelete && (
							<div className="border-t border-border/70 pt-3">
								<DeleteIssueDialogButton
									issueId={issue.id}
									issueTitle={issue.name}
									className="w-full justify-center"
								/>
							</div>
						)}
					</section>

					{/* Reporter Card */}
					<section
						aria-label="Issue reporter"
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							Reported by
						</h2>
						<div className="flex items-center gap-3">
							<UserAvatar user={issue.reporter} width={44} height={44} />
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-foreground">
									{issue.reporter.name}
								</p>
								<p className="text-xs text-muted-foreground">
									{FULL_DATE_FMT.format(createdDate)}
								</p>
							</div>
						</div>
					</section>

					{/* Read-Only Location Map (100% SSR + Next.js cached reverse geocode) */}
					<Suspense fallback={<MapCardSkeleton />}>
						<IssueLocationCard location={issue.location} />
					</Suspense>

					{/* Request Progress Update (0 KB JS Link) */}
					<section
						aria-label="Request progress update"
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex flex-col gap-1">
							<h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								Progress Updates
							</h2>
							<p className="text-xs leading-relaxed text-muted-foreground">
								Have an update on this issue? Share the latest status and optional
								proof photos.
							</p>
						</div>
						<Link
							href={`/issue-update/${issue.id}`}
							className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
							<ClipboardPenLine className="size-4" aria-hidden="true" />
							<span>Request Progress Update</span>
						</Link>
					</section>
				</aside>
			</div>
		</div>
	);
}
