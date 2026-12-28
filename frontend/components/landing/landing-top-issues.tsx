import { ArrowRight, MapPin, Plus } from "lucide-react";
import Link from "next/link";

import { IssueCard } from "@/components/issues/issue-card";

export interface LandingTopIssuesProps {
	issues: Issue[];
}

export function LandingTopIssues({ issues }: LandingTopIssuesProps) {
	return (
		<section aria-labelledby="landing-top-issues-heading" className="flex flex-col gap-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div className="flex flex-col gap-1.5">
					<h2
						id="landing-top-issues-heading"
						className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						Recently reported across neighborhoods
					</h2>
					<p className="text-sm text-muted-foreground sm:text-base">
						Real civic reports submitted by residents and tracked openly in real time.
					</p>
				</div>

				<Link
					href="/issues"
					className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
					<span>Search all issues</span>
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>

			{issues.length > 0 ? (
				<div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
					{issues.slice(0, 6).map((issue) => (
						<IssueCard key={issue.id} issue={issue} />
					))}
				</div>
			) : (
				<div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-14 text-center shadow-(--shadow-card)">
					<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
						<MapPin className="size-6" aria-hidden="true" />
					</div>
					<div className="flex max-w-md flex-col gap-1.5">
						<h3 className="text-lg font-semibold text-foreground">
							Your neighborhood feed is ready for its first report
						</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							No active issues have been logged yet. Spot a pothole, water leak, or
							broken streetlight? Share it so your ward can act on it.
						</p>
					</div>
					<Link
						href="/report-issue"
						className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
						<Plus className="size-4" aria-hidden="true" />
						<span>Submit the first report</span>
					</Link>
				</div>
			)}
		</section>
	);
}
