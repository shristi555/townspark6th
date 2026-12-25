import type { Metadata } from "next";

import { ProfileView } from "@/components/profile/profile-view";
import { fetchMyProfile } from "@/lib/services/profile-service";

export const metadata: Metadata = {
	title: "My Profile — Townspark",
	description: "View your Townspark profile, civic impact statistics, and reported issues.",
};

export default async function MyProfilePage() {
	const profile = await fetchMyProfile();

	return <ProfileView profile={profile} isOwnProfile />;
}
