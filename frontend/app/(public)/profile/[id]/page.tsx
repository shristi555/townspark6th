import { getServerUser } from "@auth/server_side_service";
import type { Metadata } from "next";

import { ProfileView } from "@/components/profile/profile-view";
import { fetchProfileById } from "@/lib/services/profile-service";

interface PublicProfilePageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PublicProfilePageProps): Promise<Metadata> {
	const { id } = await params;
	const profile = await fetchProfileById(id);

	return {
		title: `${profile.name} — Townspark`,
		description: `View ${profile.name}'s civic impact and reported issues on Townspark.`,
	};
}

export default async function PublicProfilePage({ params }: PublicProfilePageProps) {
	const { id } = await params;
	const [profile, currentUser] = await Promise.all([fetchProfileById(id), getServerUser()]);

	return <ProfileView profile={profile} isOwnProfile={currentUser.id === profile.id} />;
}
