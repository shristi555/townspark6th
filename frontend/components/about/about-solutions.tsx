import { ArrowRight } from "lucide-react";
import Link from "next/link";

const PROBLEM_SOLUTIONS = [
	{
		problem: "Lost complaints & zero visibility",
		feature: "Public Issue Registry & Timelines",
		how: "Every report lives on a permanent public page with searchable category filters, live status history, and transparent deletion logs if ever discarded.",
	},
	{
		problem: "Ambiguous street descriptions",
		feature: "Pinpoint Map Coordinates & Photo Proof",
		how: "Citizens drop an exact latitude/longitude pin with reverse-geocoded place names and attach multi-photo evidence directly from their device.",
	},
	{
		problem: "Siloed citizen voices",
		feature: "Neighborhood Likes, Comments & Progress Requests",
		how: "Residents upvote pressing issues to surface priority, discuss updates in threaded comments, and submit on-site progress proof for review.",
	},
	{
		problem: "Unverified closures",
		feature: "Admin Moderation & Proof Verification Console",
		how: "Dedicated municipal moderation queues require review reasons before community progress updates change an issue's official status.",
	},
] as const;

export function AboutSolutions() {
	return (
		<section
			aria-labelledby="about-solutions-heading"
			className="flex flex-col gap-8 border-t border-border pt-12">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div className="flex max-w-2xl flex-col gap-2">
					<h2
						id="about-solutions-heading"
						className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						How Townspark solves each gap
					</h2>
					<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
						Every feature in the platform maps directly to a real bottleneck in local
						civic reporting.
					</p>
				</div>

				<Link
					href="/issues"
					className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
					<span>Explore live issues</span>
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>

			<div className="overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card)">
				<div className="hidden border-b border-border bg-muted/40 px-6 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid md:grid-cols-12 md:gap-6">
					<span className="md:col-span-3">Challenge</span>
					<span className="md:col-span-3">Townspark Feature</span>
					<span className="md:col-span-6">How it works</span>
				</div>

				<ul className="divide-y divide-border">
					{PROBLEM_SOLUTIONS.map((item) => (
						<li
							key={item.feature}
							className="grid grid-cols-1 gap-3 px-6 py-5 md:grid-cols-12 md:items-baseline md:gap-6">
							<span className="text-sm font-medium text-muted-foreground md:col-span-3">
								{item.problem}
							</span>
							<span className="text-base font-semibold text-foreground md:col-span-3">
								{item.feature}
							</span>
							<p className="text-sm leading-relaxed text-muted-foreground md:col-span-6">
								{item.how}
							</p>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
