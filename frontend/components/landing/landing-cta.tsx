import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

export function LandingCta() {
	return (
		<section
			aria-labelledby="landing-cta-heading"
			className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary px-6 py-10 text-primary-foreground shadow-(--shadow-card) sm:px-10 sm:py-12 lg:flex-row lg:items-center">
			<div className="flex max-w-2xl flex-col gap-2">
				<h2
					id="landing-cta-heading"
					className="text-2xl font-bold tracking-tight sm:text-3xl">
					Spot an issue on your street today?
				</h2>
				<p className="text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
					Create a free citizen account in under a minute, log what needs fixing, and help
					your neighborhood hold progress in plain sight.
				</p>
			</div>

			<div className="flex flex-wrap items-center gap-3 lg:shrink-0">
				<Link
					href="/report-issue"
					className="inline-flex h-11 items-center gap-2 rounded-xl bg-background px-5 text-sm font-semibold text-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
					<Plus className="size-4" aria-hidden="true" />
					<span>Report Issue</span>
				</Link>

				<Link
					href="/signup"
					className="inline-flex h-11 items-center gap-2 rounded-xl border border-primary-foreground/30 px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
					<span>Join Townspark</span>
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
}
