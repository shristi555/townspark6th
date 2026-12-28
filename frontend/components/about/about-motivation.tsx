export function AboutMotivation() {
	return (
		<section
			aria-labelledby="about-motivation-heading"
			className="rounded-2xl border border-border bg-card p-6 shadow-(--shadow-card) sm:p-10">
			<div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
				<div className="flex flex-col gap-3 lg:col-span-5">
					<h2
						id="about-motivation-heading"
						className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						Why we built Townspark
					</h2>
					<blockquote className="border-l-2 border-primary pl-4 text-base font-medium leading-relaxed text-foreground">
						&ldquo;When residents can see that their report is recorded, located, and
						actually moving forward, civic trust stops being an abstract promise.&rdquo;
					</blockquote>
				</div>

				<div className="flex flex-col gap-4 text-[15px] leading-relaxed text-muted-foreground sm:text-base lg:col-span-7">
					<p>
						Across growing cities and municipalities, small issues — a flooded drain, a
						collapsed sidewalk, a dark intersection — stay unresolved for months not
						because nobody cares, but because reporting is fragmented across informal
						calls, private messages, and paper logs.
					</p>
					<p>
						Residents rarely hear whether their complaint was received, neighbors end up
						reporting the same hazard repeatedly without visibility, and ward offices
						lack a structured record of photos, coordinates, and resolution proof.
						Townspark was created to replace that silence with one transparent civic
						workspace.
					</p>
				</div>
			</div>
		</section>
	);
}
