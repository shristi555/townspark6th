import { getServerUser } from "@auth/server_side_service";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { IssueProgressForm } from "@/components/issues/issue-progress-form";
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

interface IssueUpdatePageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: IssueUpdatePageProps): Promise<Metadata> {
	const { id } = await params;
	const issue = await fetchIssueById(id);

	return {
		title: `Update Progress: ${issue.name} — Townspark`,
		description: `Submit a progress update for "${issue.name}".`,
	};
}

export default async function IssueUpdatePage({ params }: IssueUpdatePageProps) {
	const { id } = await params;
	const [issue, user] = await Promise.all([fetchIssueById(id), getServerUser()]);

	const isAutoApproved = user.isAdmin() || issue.reporterId === user.id;
	const statusStyle = STATUS_STYLES[issue.status] ?? STATUS_STYLES.pending;

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
			{/* Back Navigation (0 KB JS) */}
			<nav aria-label="Breadcrumb">
				<Link
					href={`/issues/${issue.id}`}
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Issue</span>
				</Link>
			</nav>

			{/* Page Header */}
			<header className="flex flex-col gap-1.5">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">
					{isAutoApproved ? "Post Progress Update" : "Request Progress Update"}
				</h1>
				<p className="text-[15px] leading-relaxed text-muted-foreground">
					{isAutoApproved
						? "Share the latest status and evidence for this issue. Your update will be published immediately."
						: "Submit a progress update with optional proof photos. An admin will review and approve it before publishing."}
				</p>
			</header>

			{/* Issue Context Summary (0 KB JS) */}
			<section
				aria-label="Target issue summary"
				className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) sm:p-5">
				<div className="flex flex-wrap items-center gap-2">
					<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
						{issue.category.name}
					</span>
					<span
						className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
						Current: {statusStyle.label}
					</span>
				</div>
				<p className="text-base font-semibold text-foreground">{issue.name}</p>
			</section>

			{/* Minimal Client Form Island */}
			<IssueProgressForm
				issueId={issue.id}
				currentStatus={issue.status}
				isAutoApproved={isAutoApproved}
			/>
		</div>
	);
}
