import { Skeleton } from "@/components/ui/skeleton";

export default function IssueDetailsLoading() {
	return (
		<div className="flex flex-col gap-6">
			{/* Back link skeleton */}
			<Skeleton className="h-5 w-36" />

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
				{/* Main Column */}
				<div className="flex min-w-0 flex-col gap-6">
					{/* Header */}
					<div className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Skeleton className="h-6 w-24 rounded-full" />
							<Skeleton className="h-6 w-20 rounded-full" />
							<Skeleton className="h-4 w-28" />
						</div>
						<Skeleton className="h-9 w-3/4" />
					</div>

					{/* Gallery */}
					<Skeleton className="aspect-[16/10] w-full rounded-xl" />

					{/* Description Card */}
					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<Skeleton className="h-5 w-36" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</div>

					{/* Discussion Card */}
					<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<Skeleton className="h-6 w-32" />
						<Skeleton className="h-24 w-full rounded-lg" />
						<div className="flex flex-col gap-4 border-t border-border/70 pt-4">
							<div className="flex gap-3">
								<Skeleton className="size-9 shrink-0 rounded-full" />
								<div className="flex flex-1 flex-col gap-2">
									<Skeleton className="h-4 w-40" />
									<Skeleton className="h-4 w-full" />
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Right Sidebar */}
				<aside className="flex flex-col gap-5">
					<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-full" />
						<div className="flex gap-2 pt-2">
							<Skeleton className="h-10 flex-1 rounded-full" />
							<Skeleton className="h-10 flex-1 rounded-full" />
						</div>
					</div>

					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<Skeleton className="h-4 w-24" />
						<div className="flex items-center gap-3">
							<Skeleton className="size-11 shrink-0 rounded-full" />
							<div className="flex flex-1 flex-col gap-1.5">
								<Skeleton className="h-4 w-32" />
								<Skeleton className="h-3.5 w-24" />
							</div>
						</div>
					</div>

					<div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<Skeleton className="h-5 w-32" />
						<Skeleton className="aspect-[16/10] w-full rounded-xl" />
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-3.5 w-1/2" />
					</div>
				</aside>
			</div>
		</div>
	);
}
