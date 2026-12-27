import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex flex-col gap-2">
					<Skeleton className="h-8 w-52" />
					<Skeleton className="h-4 w-80 max-w-full" />
				</div>
				<Skeleton className="h-10 w-48 rounded-xl" />
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: 5 }).map((_, index) => (
					<div
						key={index}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-4">
							<div className="flex flex-col gap-2">
								<Skeleton className="h-3.5 w-28" />
								<Skeleton className="h-8 w-16" />
							</div>
							<Skeleton className="size-11 rounded-full" />
						</div>
						<Skeleton className="h-3.5 w-36" />
					</div>
				))}
			</div>

			<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-2">
					<Skeleton className="h-5 w-44" />
					<Skeleton className="h-4 w-72 max-w-full" />
				</div>
				<div className="flex gap-2">
					<Skeleton className="h-9 w-20 rounded-lg" />
					<Skeleton className="h-9 w-20 rounded-lg" />
					<Skeleton className="h-9 w-20 rounded-lg" />
				</div>
			</div>
		</div>
	);
}
