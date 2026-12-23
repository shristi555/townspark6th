import { getServerUser } from "@auth/server_side_service";

import { LoginButton } from "@/components/auth";
import { SsrCarousel } from "@/components/carousel/carousel";
import { CommentThread } from "@/components/comments/comment-thread";
import { IssueCard } from "@/components/issues/issue-card";
import { IssueGallery } from "@/components/issues/issue-gallery";
import { ProgressTimeline, type TimelineEntry } from "@/components/issues/progress-timeline";
import { LocationPicker } from "@/components/map/location-picker";
import { MapViewOnly } from "@/components/map/map-only-view";
import ResponsiveGrid from "@/components/responsive-grid";

function getRandomInt(): string {
	return Math.floor(Math.random() * 1000000).toString();
}

/**
 * Slices the array randomly with random shuffled values,
 * it is not guranteed what is output
 *
 * @returns returns the sliced array
 */
function shuffleArray<T>(
	array: T[],
	options?: {
		min?: number;
		max?: number;
	},
): T[] {
	const { min = 0, max = array.length } = options || {};
	const shuffledArray = [...array].sort(() => Math.random() - 0.5);
	return shuffledArray.slice(min, max);
}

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
		// municipalityId: "municipality-1",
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
		// municipality: {
		// 	id: "municipality-1",
		// 	createdAt: now,
		// 	updatedAt: now,
		// 	name: "Kathmandu",
		// 	location: [27.7172, 85.324],
		// },
	};

	const dummyImages = [
		"/images/issue-drainage.jpg",
		"/images/issue-pothole.jpg   ",
		"/images/issue-waste.jpg",
		"/images/issue-park.jpg",
		"/images/issue-streetlight.jpg",
		"/images/issue-water-leak.jpg",
	];

	const dummyTimelineEntries: TimelineEntry[] = [
		{
			date: now,
			description: "I have reported an issue to the authorities.",
			id: getRandomInt(),
			title: "Issue reported",
			images: shuffleArray(dummyImages),
		},
		{
			date: now,
			description: "Municipality has started working on the issue.",
			id: getRandomInt(),
			title: "Work started",
		},
		{
			date: now,
			description: "The issue has been resolved.",
			id: getRandomInt(),
			title: "Issue resolved",
			images: shuffleArray(dummyImages),
		},
		{
			date: now,
			description: "We are now seeking community feedback on the resolution.",
			id: getRandomInt(),
			title: "Community feedback requested",
			images: shuffleArray(dummyImages),
		},
	];

	// ---- Dummy comments (10 top-level, 0-4 replies each) ----
	type Author = IssueCommentDetails["author"];

	const authors: Author[] = [
		{ id: "user-1", name: "Ram Sharma", image: dummyImages[0] },
		{ id: "user-2", name: "Sita Karki", image: dummyImages[2] },
		{ id: "user-3", name: "Bikash Thapa", image: null },
		{ id: "user-4", name: "Anita Gurung", image: dummyImages[3] },
		{ id: "user-5", name: "Prakash Adhikari", image: dummyImages[4] },
		{ id: "user-6", name: "Mina Shrestha", image: null },
		{ id: "user-7", name: "Kiran Rai", image: dummyImages[5] },
		{ id: "user-8", name: "Sunita Poudel", image: dummyImages[1]?.trim() },
	];
	const author = (i: number): Author => authors[i % authors.length]!;
	const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

	type Reply = IssueCommentDetails["replies"][number];
	const makeReply = (
		id: string,
		parentId: string,
		authorIdx: number,
		body: string,
		ago: number,
	): Reply => ({
		id,
		parentId,
		issueId: dummyIssue.id,
		userId: author(authorIdx).id,
		author: author(authorIdx),
		body,
		totalLikes: 0,
		isLiked: false,
		createdAt: minutesAgo(ago),
		updatedAt: minutesAgo(ago),
	});

	const makeComment = (
		n: number,
		authorIdx: number,
		body: string,
		ago: number,
		replies: [authorIdx: number, body: string, ago: number][] = [],
	): IssueCommentDetails => {
		const id = `comment-${n}`;
		return {
			id,
			parentId: null,
			issueId: dummyIssue.id,
			userId: author(authorIdx).id,
			author: author(authorIdx),
			body,
			totalLikes: 0,
			isLiked: false,
			createdAt: minutesAgo(ago),
			updatedAt: minutesAgo(ago),
			replies: replies.map(([a, b, t], i) => makeReply(`${id}-reply-${i + 1}`, id, a, b, t)),
		};
	};

	const dummyComments: IssueCommentDetails[] = [
		makeComment(
			1,
			1,
			"I pass by here every morning and it has gotten much worse after last week's rain. Two-wheelers are swerving into the other lane to avoid it.",
			2880,
			[
				[2, "Same here. Almost got hit by a bus yesterday trying to dodge it.", 2700],
				[0, "That's exactly why I reported it. Hopefully the ward office acts soon.", 2600],
				[4, "Can confirm, it's deeper than it looks in the photo.", 2400],
			],
		),
		makeComment(
			2,
			3,
			"Thanks for reporting this! Has anyone contacted the ward office directly?",
			2500,
			[
				[
					0,
					"I called them on Sunday. They said an engineer will inspect it this week.",
					2300,
				],
				[3, "Good to know, please update us if you hear back.", 2200],
			],
		),
		makeComment(
			3,
			5,
			"This road has been neglected for years. Every monsoon it's the same story.",
			2100,
		),
		makeComment(
			4,
			2,
			"Please put some cones or a warning sign around it until it's fixed. Someone is going to get hurt at night.",
			1800,
			[
				[6, "Agree, there are no streetlights near the junction either.", 1700],
				[1, "I'll mention both in the ward meeting on Friday.", 1500],
				[4, "Thank you, that would help a lot.", 1450],
				[
					7,
					"Some locals put a few bricks around it, but they've been moved already.",
					1300,
				],
			],
		),
		makeComment(
			5,
			6,
			"Is this the same pothole that was patched in March? It didn't last long.",
			1500,
			[[0, "Yes, same spot. The patch was just gravel and it washed away.", 1400]],
		),
		makeComment(
			6,
			4,
			"Upvoted. Shopkeepers nearby say customers are avoiding this side of the market because of the traffic jam.",
			1200,
		),
		makeComment(
			7,
			7,
			"Update: saw a municipality truck drop some materials nearby this morning. Looks like work might start soon 🤞",
			720,
			[
				[0, "Great news, thanks for the update!", 690],
				[2, "Let's hope they actually do a proper job this time.", 650],
			],
		),
		makeComment(
			8,
			0,
			"Added a few more photos from today. The edges of the hole are crumbling now.",
			480,
			[
				[
					5,
					"Those photos make it very clear. Hope the authorities take it seriously.",
					420,
				],
				[3, "It really is getting bigger every day.", 400],
				[1, "Shared this with our neighbourhood group as well.", 380],
			],
		),
		makeComment(
			9,
			3,
			"Does anyone know who is responsible for this stretch, the ward or the metropolitan city?",
			240,
			[
				[
					1,
					"It's a municipality road, so it falls under the metropolitan city office.",
					200,
				],
				[6, "I believe the ward can still file a repair request on its behalf.", 180],
			],
		),
		makeComment(
			10,
			5,
			"Thank you everyone for staying active on this. Hopefully it gets resolved quickly!",
			30,
		),
	];

	dummyIssue.commentsCount = dummyComments.reduce((sum, c) => sum + 1 + c.replies.length, 0);

	return (
		<>
			<h1>You are not logged in</h1>
			<LoginButton></LoginButton>
			<LocationPicker initialLatLng={[26.6736, 87.3812]} />
			<LocationPicker initialLatLng={[27.6736, 85.3135]} circleSize={500} />
			<MapViewOnly
				latLng={[27.6736, 85.3135]}
				placeName="Jawalakhel Chowk, Ward 4, Lalitpur"
			/>
			<ResponsiveGrid className="mx-8">
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
				<IssueCard issue={dummyIssue}></IssueCard>
			</ResponsiveGrid>
			<IssueGallery images={dummyImages} />
			<ProgressTimeline entries={dummyTimelineEntries}></ProgressTimeline>
			<CommentThread comments={dummyComments}></CommentThread>
			<SsrCarousel images={dummyImages}></SsrCarousel>
		</>
	);
}
