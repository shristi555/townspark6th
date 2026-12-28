const PROBLEM_STATEMENTS = [
	{
		title: "Complaints disappear without a trace",
		detail: "Citizens report hazards by phone or walk-in visits with no reference trail, no status history, and no way to know whether work ever started.",
	},
	{
		title: "Vague locations slow down field crews",
		detail: "Text-only descriptions like 'near the old chowk' force municipal teams to waste hours locating the exact pothole, pole, or pipe leak.",
	},
	{
		title: "Communities have no shared visibility",
		detail: "Neighbors living on the same street cannot see existing reports, add supporting context, or confirm when a repair is genuinely completed.",
	},
	{
		title: "Unverified status updates erode trust",
		detail: "Marking issues resolved without on-site proof leaves residents skeptical when the underlying street problem remains untouched.",
	},
] as const;

export function AboutProblems() {
	return (
		<section
			aria-labelledby="about-problems-heading"
			className="grid grid-cols-1 gap-8 border-t border-border pt-12 lg:grid-cols-12 lg:gap-12">
			<div className="flex flex-col gap-3 lg:col-span-4">
				<h2
					id="about-problems-heading"
					className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					The problems holding local response back
				</h2>
				<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
					Before writing a line of code, we focused on the recurring friction points
					experienced by residents and ward staff alike.
				</p>
			</div>

			<div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:col-span-8">
				{PROBLEM_STATEMENTS.map((problem) => (
					<div
						key={problem.title}
						className="flex flex-col gap-2 border-t border-border pt-4">
						<h3 className="text-base font-semibold text-foreground">{problem.title}</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							{problem.detail}
						</p>
					</div>
				))}
			</div>
		</section>
	);
}
