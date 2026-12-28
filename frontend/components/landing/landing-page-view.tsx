import { searchCategories } from "@/lib/services/categories-service";
import { searchIssues } from "@/lib/services/issue-service";

import { LandingCta } from "./landing-cta";
import { LandingFeatures } from "./landing-features";
import { LandingHero } from "./landing-hero";
import { LandingIntro } from "./landing-intro";
import { LandingStats } from "./landing-stats";
import { LandingTopIssues } from "./landing-top-issues";
import { SiteFooter } from "./site-footer";

export async function LandingPageView() {
	const [topIssuesRes, resolvedRes, inProgressRes, categoriesRes] = await Promise.all([
		searchIssues({ page: 1, limit: 6 }),
		searchIssues({ page: 1, limit: 1, status: "resolved" }),
		searchIssues({ page: 1, limit: 1, status: "in_progress" }),
		searchCategories({ page: 1, limit: 1 }),
	]);

	return (
		<div className="flex flex-col gap-16 sm:gap-20">
			<LandingHero />
			<LandingIntro />
			<LandingTopIssues issues={topIssuesRes.data} />
			<LandingFeatures />
			<LandingStats
				totalIssues={topIssuesRes.meta.totalItems}
				resolvedIssues={resolvedRes.meta.totalItems}
				inProgressIssues={inProgressRes.meta.totalItems}
				totalCategories={categoriesRes.meta.totalItems}
			/>
			<LandingCta />
			<SiteFooter />
		</div>
	);
}
