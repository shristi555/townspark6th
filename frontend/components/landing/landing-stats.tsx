export interface LandingStatsProps {
	totalIssues: number;
	resolvedIssues: number;
	inProgressIssues: number;
	totalCategories: number;
}

const NUMBER_FMT = new Intl.NumberFormat("en-US");

interface StatDisplay {
	label: string;
	value: string;
	note: string;
}

function buildOptimisticStats({
	totalIssues,
	resolvedIssues,
	inProgressIssues,
	totalCategories,
}: LandingStatsProps): StatDisplay[] {
	return [
		{
			label: "Community Reports",
			value: totalIssues > 0 ? NUMBER_FMT.format(totalIssues) : "Open",
			note:
				totalIssues > 0
					? "Active civic issues logged on the public record"
					: "Ready for your neighborhood's first report",
		},
		{
			label: "Issues Resolved",
			value: resolvedIssues > 0 ? NUMBER_FMT.format(resolvedIssues) : "Verified",
			note:
				resolvedIssues > 0
					? "Confirmed fixed with documented completion proof"
					: "Every fix is tracked through transparent review",
		},
		{
			label: "Work In Progress",
			value: inProgressIssues > 0 ? NUMBER_FMT.format(inProgressIssues) : "Live",
			note:
				inProgressIssues > 0
					? "Reports actively being addressed across wards"
					: "Real-time status updates as crews respond",
		},
		{
			label: "Civic Categories",
			value: totalCategories > 0 ? NUMBER_FMT.format(totalCategories) : "All Wards",
			note:
				totalCategories > 0
					? "Structured issue tracks from roads to water supply"
					: "Covering roads, lighting, water, waste, and safety",
		},
	];
}

export function LandingStats(props: LandingStatsProps) {
	const items = buildOptimisticStats(props);

	return (
		<section
			aria-labelledby="landing-stats-heading"
			className="flex flex-col gap-6 border-y border-border py-10">
			<div className="flex flex-col gap-1.5">
				<h2
					id="landing-stats-heading"
					className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Platform pulse
				</h2>
				<p className="text-sm text-muted-foreground sm:text-base">
					Live activity pulled directly from the Townspark civic registry.
				</p>
			</div>

			<dl className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
				{items.map((item) => (
					<div key={item.label} className="flex flex-col gap-1.5">
						<dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							{item.label}
						</dt>
						<dd className="font-mono text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
							{item.value}
						</dd>
						<dd className="text-xs leading-relaxed text-muted-foreground">
							{item.note}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
