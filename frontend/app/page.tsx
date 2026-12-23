import { getServerUser } from "@auth/server_side_service";
import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AppLayout } from "@/components/app-layout";
import { LoginButton, LogoutButton } from "@/components/auth";
import {
	IssueCategoryBar,
	IssueCategoryBarSkeleton,
} from "@/components/issues/issue-category-bar";
import { IssueFeedSection, IssueFeedSkeleton } from "@/components/issues/issue-feed-section";
import { IssueFeedToolbar } from "@/components/issues/issue-feed-toolbar";

export default async function Home({ searchParams }: SearchFilterProps) {
	const [user, resolvedParams] = await Promise.all([getServerUser(), searchParams]);
	const suspenseKey = JSON.stringify(resolvedParams);

	return (
		<AppLayout contained>
			<div className="flex flex-col gap-6">
				{/* Page Header */}
				<header className="flex flex-wrap items-center justify-between gap-4">
					<div className="flex flex-col gap-1">
						<h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
							Community Issue Feed
						</h1>
						<p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
							Browse, search, and track civic issues reported across your locality.
						</p>
					</div>

					<div className="flex items-center gap-2.5">
						<Link
							href="/report-issue"
							className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-light-primary px-4 font-label text-label-sm text-light-on-primary transition-opacity hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary">
							<Plus className="size-4" aria-hidden="true" />
							<span>Report Issue</span>
						</Link>
						{user.isLoggedIn() ? <LogoutButton /> : <LoginButton />}
					</div>
				</header>

				{/* Search, Sort & Date Range Toolbar */}
				<Suspense fallback={null}>
					<IssueFeedToolbar />
				</Suspense>

				{/* Category Filter Strip (fetched via cached service in its own Server Component) */}
				<Suspense fallback={<IssueCategoryBarSkeleton />}>
					<IssueCategoryBar />
				</Suspense>

				{/* Issue Grid + Pagination (fetched via cached service in its own Server Component) */}
				<Suspense key={suspenseKey} fallback={<IssueFeedSkeleton />}>
					<IssueFeedSection searchParams={searchParams} />
				</Suspense>
			</div>
		</AppLayout>
	);
}
