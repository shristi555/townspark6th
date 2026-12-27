import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export interface AdminPageHeaderProps {
	title: string;
	description?: string;
	backHref?: string;
	backLabel?: string;
	actions?: React.ReactNode;
}

export function AdminPageHeader({
	title,
	description,
	backHref,
	backLabel = "Back",
	actions,
}: AdminPageHeaderProps) {
	return (
		<header className="flex flex-col gap-3 border-b border-border pb-5">
			{backHref && (
				<nav aria-label="Breadcrumb">
					<Link
						href={backHref}
						className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
						<ArrowLeft className="size-4" aria-hidden="true" />
						<span>{backLabel}</span>
					</Link>
				</nav>
			)}

			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex min-w-0 flex-col gap-1">
					<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						{title}
					</h1>
					{description && (
						<p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
					)}
				</div>

				{actions && (
					<div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
				)}
			</div>
		</header>
	);
}
