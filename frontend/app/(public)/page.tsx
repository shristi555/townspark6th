import { getServerUser } from "@auth/server_side_service";
import type { SearchFilterProps } from "@utils/url-helper";

import { IssueFeedView } from "@/components/issues/issue-feed-view";
import { LandingPageView } from "@/components/landing/landing-page-view";

export default async function Home({ searchParams }: SearchFilterProps) {
	const user = await getServerUser();

	if (!user.isLoggedIn()) {
		return <LandingPageView />;
	}

	return <IssueFeedView searchParams={searchParams} basePath="/" />;
}
