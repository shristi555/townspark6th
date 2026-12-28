import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { AppImage } from "@/components/image/app-image";

const INTRO_IMAGE_URL =
	"https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80";

export function LandingIntro() {
	return (
		<section
			aria-labelledby="landing-intro-heading"
			className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-border bg-card p-6 shadow-(--shadow-card) sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-10">
			<div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-muted lg:col-span-5">
				<AppImage
					src={INTRO_IMAGE_URL}
					alt="Neighbors collaborating together in a local community"
					sizePreset="content"
					className="object-cover"
				/>
			</div>

			<div className="flex flex-col gap-4 lg:col-span-7">
				<h2
					id="landing-intro-heading"
					className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Built for everyday citizens and responsive municipalities.
				</h2>

				<p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
					Civic complaints often vanish into phone calls, paper registers, or scattered
					social posts. Townspark brings every neighborhood report onto one shared public
					record with exact map coordinates, photo proof, and community-verified progress
					timelines.
				</p>

				<div className="pt-1">
					<Link
						href="/about"
						className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:underline">
						<span>Read our story and motivation</span>
						<ArrowUpRight className="size-4" aria-hidden="true" />
					</Link>
				</div>
			</div>
		</section>
	);
}
