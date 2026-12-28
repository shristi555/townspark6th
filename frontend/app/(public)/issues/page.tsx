import type { SearchFilterProps } from "@utils/url-helper";
import type { Metadata } from "next";

import { IssueFeedView } from "@/components/issues/issue-feed-view";

export const metadata: Metadata = {
	title: "Community Issues — Townspark",
	description: "Browse, search, and track civic issues reported across your locality.",
};

export default async function IssuesPage({ searchParams }: SearchFilterProps) {
	return <IssueFeedView searchParams={searchParams} basePath="/issues" />;
}
