import { Camera, ChevronDown } from "lucide-react";

import { IssueGallery } from "./issue-gallery";

export interface TimelineEntry {
	id: string;
	date: Date | string;
	title: string;
	description: string;
	badge?: string;
	images?: string[];
}

interface ProgressTimelineProps {
	heading?: string;
	entries: TimelineEntry[];
	/** Uses native HTML <details name="..."> so only one item opens at a time */
	exclusiveGroupName?: string;
	className?: string;
}

// Hoisted formatters: zero per-render allocations, no date library
const MONTH_DAY_FMT = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
});
const YEAR_FMT = new Intl.DateTimeFormat("en-US", { year: "numeric" });
const FULL_DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

function parseDate(value: Date | string): Date {
	return value instanceof Date ? value : new Date(value);
}

export function ProgressTimeline({
	heading = "Progress Timeline",
	entries,
	exclusiveGroupName,
	className = "",
}: ProgressTimelineProps) {
	if (entries.length === 0) return null;

	return (
		<section
			aria-label={heading}
			className={`rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-[clamp(1rem,3vw,1.75rem)] ${className}`}>
			<h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-[clamp(1rem,2.5vw,1.5rem)]">
				{heading}
			</h2>

			<ol className="flex flex-col">
				{entries.map((entry, index) => {
					const isLast = index === entries.length - 1;
					const hasImages = (entry.images?.length ?? 0) > 0;
					const dateObj = parseDate(entry.date);
					const isoDate = dateObj.toISOString();

					return (
						<li
							key={entry.id}
							className="relative grid grid-cols-[auto_1fr] gap-x-[clamp(0.75rem,2vw,1.25rem)]">
							{/* Left Rail: Date Node + Vertical Dotted Connector */}
							<div className="flex flex-col items-center">
								<time
									dateTime={isoDate}
									title={FULL_DATE_FMT.format(dateObj)}
									className={`relative z-10 flex w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-center font-mono tabular-nums leading-tight ${
										index === 0
											? "border-light-primary dark:border-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary"
											: "border-light-outline dark:border-dark-outline bg-background text-light-on-surface dark:text-dark-on-surface"
									}`}>
									<span className="text-[11px] font-semibold uppercase tracking-wide">
										{MONTH_DAY_FMT.format(dateObj)}
									</span>
									<span className="text-[10px] opacity-70">
										{YEAR_FMT.format(dateObj)}
									</span>
								</time>

								{!isLast && (
									<span
										aria-hidden="true"
										className="my-1.5 w-0 flex-1 border-l-2 border-dotted border-light-outline dark:border-dark-outline"
									/>
								)}
							</div>

							{/* Right Column: Static Block OR Native <details> Accordion */}
							<div className={isLast ? "pb-0" : "pb-[clamp(1.25rem,3vw,2rem)]"}>
								{hasImages && entry.images ? (
									<details
										name={exclusiveGroupName}
										className="group rounded-lg border border-light-outline/70 dark:border-dark-outline/70 bg-background/50 transition-colors open:border-light-primary/40 dark:open:border-dark-primary/40">
										<summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-[clamp(0.75rem,2vw,1rem)] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg [&::-webkit-details-marker]:hidden">
											<div className="min-w-0 flex-1">
												<div className="flex flex-wrap items-center gap-2">
													<h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
														{entry.title}
													</h3>
													{entry.badge && (
														<span className="inline-flex items-center rounded-full bg-light-secondary-container dark:bg-dark-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-primary dark:text-dark-primary">
															{entry.badge}
														</span>
													)}
												</div>
												<p className="mt-1 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
													{entry.description}
												</p>
											</div>

											<span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-light-outline dark:border-dark-outline px-2.5 py-1 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:border-light-primary group-hover:text-light-primary transition-colors">
												<Camera
													className="h-3.5 w-3.5"
													aria-hidden="true"
												/>
												<span>{entry.images.length}</span>
												<ChevronDown
													className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180"
													aria-hidden="true"
												/>
											</span>
										</summary>

										<div className="border-t border-light-outline/60 dark:border-dark-outline/60 p-[clamp(0.75rem,2vw,1rem)]">
											<IssueGallery images={entry.images} priority={false} />
										</div>
									</details>
								) : (
									<div className="py-1">
										<div className="flex flex-wrap items-center gap-2">
											<h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
												{entry.title}
											</h3>
											{entry.badge && (
												<span className="inline-flex items-center rounded-full bg-light-secondary-container dark:bg-dark-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-primary dark:text-dark-primary">
													{entry.badge}
												</span>
											)}
										</div>
										<p className="mt-1 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
											{entry.description}
										</p>
									</div>
								)}
							</div>
						</li>
					);
				})}
			</ol>
		</section>
	);
}
