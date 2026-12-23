import type { Metadata } from "next";

import { ReportIssueForm } from "@/components/issues/report-issue-form";
import { searchCategories } from "@/lib/services/categories-service";

export const metadata: Metadata = {
	title: "Report an Issue — Townspark",
	description: "Report a civic issue in your neighborhood with exact location and photos.",
};

export default async function ReportIssuePage() {
	const categoriesResult = await searchCategories({ page: 1, limit: 100 });

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-col gap-1.5">
				<h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
					Report an Issue
				</h1>
				<p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
					Share details, photos, and the exact location so your municipality and neighbors
					can track and resolve it.
				</p>
			</header>

			<ReportIssueForm categories={categoriesResult.data} />
		</div>
	);
}
