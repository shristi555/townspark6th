import { Skeleton } from "@/components/ui/skeleton";

export default function AdminCategoriesLoading() {
	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3 border-b border-border pb-5">
				<Skeleton className="h-4 w-32" />
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-2">
						<Skeleton className="h-8 w-44" />
						<Skeleton className="h-4 w-96 max-w-full" />
					</div>
					<Skeleton className="h-10 w-40 rounded-xl" />
				</div>
			</div>

			<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
				<div className="divide-y divide-border">
					{Array.from({ length: 5 }).map((_, index) => (
						<div
							key={index}
							className="flex flex-col gap-3 px-4 py-4 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
							<div className="flex items-center gap-3">
								<Skeleton className="size-9 rounded-lg" />
								<Skeleton className="h-4 w-44 max-w-full" />
							</div>
							<Skeleton className="h-3.5 w-24" />
							<Skeleton className="h-8 w-28 rounded-lg" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
