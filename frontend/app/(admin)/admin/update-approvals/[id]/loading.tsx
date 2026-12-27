import { Skeleton } from "@/components/ui/skeleton";

export default function UpdateApprovalDetailsLoading() {
	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3 border-b border-border pb-5">
				<Skeleton className="h-4 w-44" />
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-2">
						<Skeleton className="h-8 w-64" />
						<Skeleton className="h-4 w-80 max-w-full" />
					</div>
					<Skeleton className="h-6 w-28 rounded-full" />
				</div>
			</div>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-3">
							<div className="flex flex-col gap-2">
								<Skeleton className="h-3.5 w-36" />
								<Skeleton className="h-7 w-72 max-w-full" />
							</div>
							<Skeleton className="h-6 w-24 rounded-full" />
						</div>

						<div className="grid grid-cols-1 gap-4 rounded-lg border border-border/80 p-4 sm:grid-cols-2">
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-4 w-40" />
							<Skeleton className="h-4 w-40" />
						</div>

						<div className="flex flex-col gap-2">
							<Skeleton className="h-4 w-28" />
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-5/6" />
							<Skeleton className="h-4 w-2/3" />
						</div>
					</div>

					<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-(--shadow-card)">
						<Skeleton className="h-5 w-32" />
						<Skeleton className="h-64 w-full rounded-2xl" />
					</div>
				</div>

				<div className="flex flex-col gap-5">
					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<Skeleton className="h-4 w-36" />
						<Skeleton className="h-10 w-full rounded-md" />
						<Skeleton className="h-10 w-full rounded-md" />
					</div>

					<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-center justify-between">
							<Skeleton className="h-3.5 w-24" />
							<Skeleton className="h-5 w-20 rounded-full" />
						</div>
						<div className="flex items-start gap-3">
							<Skeleton className="size-20 shrink-0 rounded-lg" />
							<div className="flex flex-1 flex-col gap-2">
								<Skeleton className="h-4 w-20 rounded-full" />
								<Skeleton className="h-5 w-full" />
							</div>
						</div>
						<Skeleton className="h-16 w-full" />
						<Skeleton className="h-9 w-full rounded-lg" />
					</div>
				</div>
			</div>
		</div>
	);
}
