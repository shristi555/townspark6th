import { ArrowLeft, MapPinOff } from "lucide-react";
import Link from "next/link";

export default function IssueNotFound() {
	return (
		<div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-(--shadow-card)">
			<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
				<MapPinOff className="size-6" aria-hidden="true" />
			</div>

			<div className="flex flex-col gap-1.5">
				<h1 className="text-xl font-bold tracking-tight text-foreground">
					Issue not found
				</h1>
				<p className="text-sm text-muted-foreground">
					The issue you are looking for may have been removed or the link may be
					incorrect.
				</p>
			</div>

			<Link
				href="/"
				className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
				<ArrowLeft className="size-4" aria-hidden="true" />
				<span>Back to Issue Feed</span>
			</Link>
		</div>
	);
}
