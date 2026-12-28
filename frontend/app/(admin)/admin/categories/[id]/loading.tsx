import { Skeleton } from "@/components/ui/skeleton";

export default function AdminCategoryDetailLoading() {
	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3 border-b border-border pb-5">
				<Skeleton className="h-4 w-32" />
				<div className="flex flex-col gap-2">
					<Skeleton className="h-8 w-56" />
					<Skeleton className="h-4 w-80 max-w-full" />
				</div>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{Array.from({ length: 4 }).map((_, index) => (
					<div
						key={index}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-4">
							<div className="flex flex-col gap-2">
								<Skeleton className="h-3.5 w-24" />
								<Skeleton className="h-8 w-14" />
							</div>
							<Skeleton className="size-11 rounded-full" />
						</div>
						<Skeleton className="h-3.5 w-32" />
					</div>
				))}
			</div>

			<div className="flex flex-col gap-4">
				<div className="flex items-center justify-between">
					<Skeleton className="h-5 w-44" />
					<Skeleton className="h-4 w-16" />
				</div>

				<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
					<div className="divide-y divide-border">
						{Array.from({ length: 5 }).map((_, index) => (
							<div
								key={index}
								className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4">
								<div className="flex flex-col gap-2">
									<Skeleton className="h-4 w-56 max-w-full" />
									<Skeleton className="h-4 w-20 rounded-full" />
								</div>
								<Skeleton className="h-5 w-20 rounded-full" />
								<div className="flex items-center gap-2">
									<Skeleton className="size-7 rounded-full" />
									<Skeleton className="h-3.5 w-24" />
								</div>
								<div className="flex items-center justify-end gap-2">
									<Skeleton className="h-8 w-20 rounded-lg" />
									<Skeleton className="h-8 w-20 rounded-lg" />
									<Skeleton className="size-8 rounded-lg" />
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
