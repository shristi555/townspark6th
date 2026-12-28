import { Trash2 } from "lucide-react";

import { DiscardedIssueCard } from "@/components/profile/discarded-issue-card";

export interface DiscardedIssuesListProps {
	issues: Issue[];
}

export function DiscardedIssuesList({ issues }: DiscardedIssuesListProps) {
	if (issues.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center shadow-(--shadow-card)">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
					<Trash2 className="size-6" aria-hidden="true" />
				</div>
				<div className="flex flex-col gap-1">
					<p className="text-base font-semibold text-foreground">No discarded issues</p>
					<p className="max-w-md text-sm text-muted-foreground">
						Issues you discard or that are removed by an administrator will appear here
						along with the reason they were discarded.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
			{issues.map((issue) => (
				<DiscardedIssueCard key={issue.id} issue={issue} />
			))}
		</div>
	);
}

export default DiscardedIssuesList;
