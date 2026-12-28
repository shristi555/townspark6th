import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

import { AppImage } from "@/components/image/app-image";

const HERO_IMAGE_URL =
	"https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=80";

export function LandingHero() {
	return (
		<section
			aria-labelledby="landing-hero-heading"
			className="grid grid-cols-1 items-center gap-10 pt-4 pb-8 lg:grid-cols-12 lg:gap-12 lg:pt-8">
			<div className="flex flex-col gap-6 lg:col-span-6">
				<h1
					id="landing-hero-heading"
					className="text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
					Turn neighborhood problems into visible, verified fixes.
				</h1>

				<p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
					Townspark gives residents a direct, transparent way to report potholes, broken
					streetlights, water leaks, and waste issues — and follow every update until the
					work is done.
				</p>

				<div className="flex flex-wrap items-center gap-3 pt-1">
					<Link
						href="/report-issue"
						className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-(--shadow-fab) transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
						<Plus className="size-4" aria-hidden="true" />
						<span>Report an Issue</span>
					</Link>

					<Link
						href="/issues"
						className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
						<span>Browse Local Issues</span>
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>
			</div>

			<div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card) lg:col-span-6">
				<AppImage
					src={HERO_IMAGE_URL}
					alt="City streets and civic neighborhood infrastructure at daylight"
					priority
					sizePreset="hero"
					className="object-cover"
				/>
			</div>
		</section>
	);
}
