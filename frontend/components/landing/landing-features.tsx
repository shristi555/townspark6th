const FEATURES = [
	{
		verb: "Pin the exact spot",
		description:
			"Drop a precise map marker with automatic address lookup so municipal crews know exactly which street corner or ward needs attention.",
	},
	{
		verb: "Attach photo evidence",
		description:
			"Upload clear on-site photos from your phone or desktop to document severity and eliminate guesswork during review.",
	},
	{
		verb: "Track verified progress",
		description:
			"Follow every status change from Pending to In Progress to Resolved on a transparent timeline backed by admin-verified proof.",
	},
	{
		verb: "Rally your neighbors",
		description:
			"Upvote urgent local reports, discuss updates in threaded comments, and submit community progress proof when repairs happen.",
	},
] as const;

export function LandingFeatures() {
	return (
		<section
			aria-labelledby="landing-features-heading"
			className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
			<div className="flex flex-col gap-3 lg:col-span-4">
				<h2
					id="landing-features-heading"
					className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Everything needed to move an issue from spotted to solved
				</h2>
				<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
					Designed to stay fast on mobile connections and effortless for any citizen to
					use without training.
				</p>
			</div>

			<dl className="divide-y divide-border border-y border-border lg:col-span-8">
				{FEATURES.map((feature) => (
					<div
						key={feature.verb}
						className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6">
						<dt className="text-base font-semibold text-foreground sm:col-span-4">
							{feature.verb}
						</dt>
						<dd className="text-sm leading-relaxed text-muted-foreground sm:col-span-8 sm:text-[15px]">
							{feature.description}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
