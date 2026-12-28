import {
	ArrowLeft,
	Calendar,
	CheckCircle2,
	Clock,
	FileText,
	Mail,
	PlusCircle,
	Shield,
} from "lucide-react";
import Link from "next/link";

import { LogoutButton } from "@/components/auth/logout-button";
import UserAvatar from "@/components/image/avatar";
import { IssueResultTab } from "@/components/issues/issue-feed-section";
import { DiscardedIssuesList } from "@/components/profile/discarded-issues-list";
import { ProfileIssuesTabs, type ProfileIssuesTab } from "@/components/profile/profile-issues-tabs";

const JOINED_DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

export interface ProfileViewProps {
	profile: UserProfileDetails;
	isOwnProfile: boolean;
	activeTab?: ProfileIssuesTab;
	discardedIssues?: Issue[];
	discardedCount?: number;
}

export function ProfileView({
	profile,
	isOwnProfile,
	activeTab = "active",
	discardedIssues,
	discardedCount,
}: ProfileViewProps) {
	const joinedDate = new Date(profile.createdAt);
	const isAdmin = profile.role === "admin";
	const resolvedDiscardedIssues = discardedIssues ?? [];
	const resolvedDiscardedCount = discardedCount ?? resolvedDiscardedIssues.length;
	const showDiscardedTab = isOwnProfile && activeTab === "discarded";

	const sortedIssues = [...profile.reportedIssues].sort(
		(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	);

	return (
		<div className="flex flex-col gap-6">
			{/* Back Navigation (0 KB JS) */}
			<nav aria-label="Breadcrumb">
				<Link
					href="/"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Issue Feed</span>
				</Link>
			</nav>

			{/* Profile Hero Card (0 KB JS + optional LogoutButton client island) */}
			<header className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:flex-row sm:items-center sm:justify-between sm:p-6">
				<div className="flex min-w-0 items-center gap-4">
					<UserAvatar user={profile} width={80} height={80} />

					<div className="flex min-w-0 flex-col gap-1.5">
						<div className="flex flex-wrap items-center gap-2">
							<h1 className="truncate text-2xl font-bold tracking-tight text-foreground">
								{profile.name}
							</h1>

							<span
								className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
									isAdmin
										? "bg-primary/15 text-primary"
										: "bg-secondary text-secondary-foreground"
								}`}>
								{isAdmin && <Shield className="size-3" aria-hidden="true" />}
								{isAdmin ? "Admin" : "Citizen"}
							</span>

							{profile.emailVerified && (
								<span className="inline-flex items-center gap-1 rounded-full bg-status-resolved px-2.5 py-0.5 text-xs font-semibold text-status-resolved-foreground">
									<CheckCircle2 className="size-3" aria-hidden="true" />
									Verified
								</span>
							)}
						</div>

						<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
							<span className="inline-flex items-center gap-1.5">
								<Calendar className="size-3.5" aria-hidden="true" />
								<time dateTime={joinedDate.toISOString()}>
									Joined {JOINED_DATE_FMT.format(joinedDate)}
								</time>
							</span>

							{isOwnProfile && (
								<span className="inline-flex items-center gap-1.5 truncate">
									<Mail className="size-3.5 shrink-0" aria-hidden="true" />
									<span className="truncate">{profile.email}</span>
								</span>
							)}
						</div>
					</div>
				</div>

				{isOwnProfile && (
					<div className="flex flex-wrap items-center gap-2 sm:shrink-0">
						<Link
							href="/report-issue"
							className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
							<PlusCircle className="size-4" aria-hidden="true" />
							<span>Report Issue</span>
						</Link>

						<div className="w-fit">
							<LogoutButton />
						</div>
					</div>
				)}
			</header>

			{/* Impact Stats Grid (0 KB JS) */}
			<section
				aria-label="Civic impact statistics"
				className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
					<div className="flex flex-col gap-1">
						<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
							Issues Reported
						</span>
						<span className="font-mono text-2xl font-bold tabular-nums text-foreground">
							{profile.totalIssueReported}
						</span>
					</div>
					<div className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
						<FileText className="size-5" aria-hidden="true" />
					</div>
				</div>

				<div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
					<div className="flex flex-col gap-1">
						<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
							In Progress
						</span>
						<span className="font-mono text-2xl font-bold tabular-nums text-foreground">
							{profile.totalIssueInProgress}
						</span>
					</div>
					<div className="flex size-10 items-center justify-center rounded-full bg-status-progress text-status-progress-foreground">
						<Clock className="size-5" aria-hidden="true" />
					</div>
				</div>

				<div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
					<div className="flex flex-col gap-1">
						<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
							Resolved
						</span>
						<span className="font-mono text-2xl font-bold tabular-nums text-foreground">
							{profile.totalIssueSolved}
						</span>
					</div>
					<div className="flex size-10 items-center justify-center rounded-full bg-status-resolved text-status-resolved-foreground">
						<CheckCircle2 className="size-5" aria-hidden="true" />
					</div>
				</div>
			</section>

			{/* Issues Section (0 KB JS tabs + Reported / Discarded views) */}
			<section aria-labelledby="profile-issues-heading" className="flex flex-col gap-4">
				{isOwnProfile && (
					<ProfileIssuesTabs
						activeTab={activeTab}
						activeCount={sortedIssues.length}
						discardedCount={resolvedDiscardedCount}
					/>
				)}

				<div className="flex items-center justify-between gap-3">
					<div className="flex items-center gap-2">
						<h2
							id="profile-issues-heading"
							className="text-lg font-semibold tracking-tight text-foreground">
							{showDiscardedTab
								? "Your Discarded Issues"
								: isOwnProfile
									? "Your Reported Issues"
									: `Issues Reported by ${profile.name}`}
						</h2>
						<span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-secondary-foreground">
							{showDiscardedTab ? resolvedDiscardedCount : sortedIssues.length}
						</span>
					</div>
				</div>

				{showDiscardedTab ? (
					<DiscardedIssuesList issues={resolvedDiscardedIssues} />
				) : sortedIssues.length > 0 ? (
					<IssueResultTab issues={sortedIssues} />
				) : (
					<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center shadow-(--shadow-card)">
						<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
							<FileText className="size-6" aria-hidden="true" />
						</div>
						<div className="flex flex-col gap-1">
							<p className="text-base font-semibold text-foreground">
								No issues reported yet
							</p>
							<p className="max-w-md text-sm text-muted-foreground">
								{isOwnProfile
									? "Spot a civic issue in your neighborhood? Report it so your municipality and community can track it."
									: `${profile.name} hasn't reported any civic issues yet.`}
							</p>
						</div>
						{isOwnProfile && (
							<Link
								href="/report-issue"
								className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
								<PlusCircle className="size-4" aria-hidden="true" />
								<span>Report Your First Issue</span>
							</Link>
						)}
					</div>
				)}
			</section>
		</div>
	);
}

export default ProfileView;
