import { ArrowLeft, Tags } from "lucide-react";
import Link from "next/link";

export default function AdminCategoryNotFound() {
	return (
		<div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-(--shadow-card)">
			<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
				<Tags className="size-6" aria-hidden="true" />
			</div>

			<div className="flex flex-col gap-1.5">
				<h1 className="text-xl font-bold tracking-tight text-foreground">
					Category not found
				</h1>
				<p className="text-sm text-muted-foreground">
					The issue category you are looking for may have been removed or the link may be
					incorrect.
				</p>
			</div>

			<Link
				href="/admin/categories"
				className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				<ArrowLeft className="size-4" aria-hidden="true" />
				<span>Back to Categories</span>
			</Link>
		</div>
	);
}
