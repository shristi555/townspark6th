import { AlertTriangle } from "lucide-react";
import Link from "next/link";

export function EmailWarning() {
	return (
		<div className="group/tip relative inline-flex">
			<Link
				href="/verify-email"
				prefetch={false}
				aria-label="Email unverified — open verification page"
				aria-describedby="email-warning-tooltip"
				className="inline-flex h-8 w-8 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive">
				<AlertTriangle className="h-4 w-4" aria-hidden="true" />
			</Link>

			<span
				id="email-warning-tooltip"
				role="tooltip"
				className="pointer-events-none invisible absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-md bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md ring-1 ring-border transition-all duration-150 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100">
				Open verification page
			</span>
		</div>
	);
}
