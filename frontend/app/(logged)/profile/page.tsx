import type { SearchFilterProps } from "@utils/url-helper";
import type { Metadata } from "next";

import type { ProfileIssuesTab } from "@/components/profile/profile-issues-tabs";
import { ProfileView } from "@/components/profile/profile-view";
import { fetchDeletedIssues } from "@/lib/services/issue-service";
import { fetchMyProfile } from "@/lib/services/profile-service";

export const metadata: Metadata = {
	title: "My Profile — Townspark",
	description: "View your Townspark profile, civic impact statistics, and reported issues.",
};

export default async function MyProfilePage({ searchParams }: SearchFilterProps) {
	const resolvedParams = await searchParams;
	const rawTab = Array.isArray(resolvedParams.tab) ? resolvedParams.tab[0] : resolvedParams.tab;
	const activeTab: ProfileIssuesTab = rawTab === "discarded" ? "discarded" : "active";

	const [profile, deletedResult] = await Promise.all([
		fetchMyProfile(),
		fetchDeletedIssues({ page: 1, limit: 50, mine: true }),
	]);

	return (
		<ProfileView
			profile={profile}
			isOwnProfile
			activeTab={activeTab}
			discardedIssues={deletedResult.data}
			discardedCount={deletedResult.meta.totalItems}
		/>
	);
}
