import { Skeleton } from "@/components/ui/skeleton";

export default function AdminUpdateApprovalsLoading() {
	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3 border-b border-border pb-5">
				<Skeleton className="h-4 w-32" />
				<div className="flex flex-col gap-2">
					<Skeleton className="h-8 w-56" />
					<Skeleton className="h-4 w-96 max-w-full" />
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<Skeleton className="h-9 w-20 rounded-lg" />
				<Skeleton className="h-9 w-24 rounded-lg" />
				<Skeleton className="h-9 w-20 rounded-lg" />
			</div>

			<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
				<div className="divide-y divide-border">
					{Array.from({ length: 5 }).map((_, index) => (
						<div
							key={index}
							className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-4">
							<div className="flex flex-col gap-2">
								<Skeleton className="h-4 w-56 max-w-full" />
								<div className="flex items-center gap-2">
									<Skeleton className="h-3.5 w-40" />
									<Skeleton className="h-4 w-16 rounded-full" />
								</div>
							</div>
							<div className="flex items-center gap-2">
								<Skeleton className="h-5 w-20 rounded-full" />
								<Skeleton className="h-5 w-20 rounded-full" />
							</div>
							<Skeleton className="h-5 w-24 rounded-full" />
							<div className="flex items-center gap-2">
								<Skeleton className="size-7 rounded-full" />
								<Skeleton className="h-3.5 w-24" />
							</div>
							<Skeleton className="size-9 rounded-lg" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
