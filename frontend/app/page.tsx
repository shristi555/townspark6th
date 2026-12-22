import { getServerUser } from "@auth/server_side_service";

import { LoginButton } from "@/components/auth";
import { IssueCard } from "@/components/issues/issue-card";
import { IssueGallery } from "@/components/issues/issue-gallery";
import ResponsiveGrid from "@/components/responsive-grid";

export default async function Home() {
	const user = await getServerUser();

	// if (user.isLoggedIn()) {
	// 	return (
	// 		<>
	// 			Welcome to the Townspark
	// 			<div>Name: {user.name}</div>
	// 			<UserAvatar user={user}></UserAvatar>
	// 		</>
	// 	);
	// }

	const now = new Date();

	const dummyIssue: Issue = {
		id: "issue-1",
		createdAt: now,
		updatedAt: now,
		categoryId: "category-1",
		municipalityId: "municipality-1",
		location: [27.7172, 85.324],
		name: "Pothole on main road",
		description: "A large pothole near the market junction is causing traffic problems.",
		reporterId: "user-1",
		status: "pending",
		images: ["https://picsum.photos/seed/issue-1/800/600"],
		likesCount: 12,
		commentsCount: 3,
		isLiked: false,
		category: {
			id: "category-1",
			createdAt: now,
			updatedAt: now,
			name: "road",
		},
		reporter: {
			id: "user-1",
			name: "Ram Sharma",
			image: null,
		},
		municipality: {
			id: "municipality-1",
			createdAt: now,
			updatedAt: now,
			name: "Kathmandu",
			location: [27.7172, 85.324],
		},
	};

	const dummyImages = [
		"/images/issue-drainage.jpg",
		"/images/issue-pothole.jpg   ",
		"/images/issue-waste.jpg",
		"/images/issue-park.jpg",
		"/images/issue-streetlight.jpg",
		"/images/issue-water-leak.jpg",
	];

	return (
		<>
			<h1>You are not logged in</h1>
			<LoginButton></LoginButton>

			<ResponsiveGrid className="mx-8">
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
			</ResponsiveGrid>

			<IssueGallery images={dummyImages} />
		</>
	);
}
