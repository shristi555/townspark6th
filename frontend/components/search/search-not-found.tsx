import Link from "next/link";

interface SearchNotFoundProps {
	message?: string;
	description?: string;
	isError?: boolean;
	resetHref?: string;
}

export function SearchNotFound({
	message = "No results found",
	description = "Try adjusting your search or filters.",
	isError = false,
	resetHref,
}: Readonly<SearchNotFoundProps>) {
	if (isError) {
		return (
			<div className="flex w-full justify-center py-12">
				<div
					role="alert"
					className="flex w-full max-w-md items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">
					<svg
						className="mt-0.5 size-5 shrink-0"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
						aria-hidden="true">
						<circle cx="12" cy="12" r="10" strokeWidth={2} />
						<path strokeLinecap="round" strokeWidth={2} d="M12 8v4m0 4h.01" />
					</svg>
					<div>
						<h2 className="text-sm font-semibold">{message}</h2>
						<p className="mt-1 text-sm text-destructive/90">{description}</p>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div
			role="status"
			className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border border-border bg-muted/50 px-6 py-20 text-center">
			<h2 className="text-xl font-medium text-foreground">{message}</h2>
			<p className="mt-2 text-sm text-muted-foreground">{description}</p>
			{resetHref && (
				<Link
					href={resetHref}
					scroll={false}
					className="mt-5 inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent">
					Clear all filters
				</Link>
			)}
		</div>
	);
}
