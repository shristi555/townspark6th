import { getEden } from "@api/client";
import { notFound } from "next/navigation";
import { cache } from "react";

export const ProfileService = {
	async getMine() {
		const eden = await getEden();
		const result = await eden.profile.mine.get();

		return result;
	},

	async getById(id: string) {
		const eden = await getEden();
		const result = await eden
			.profile({
				id,
			})
			.get();

		return result;
	},
};

export const fetchMyProfile = cache(async () => {
	const { data, error } = await ProfileService.getMine();
	if (error) {
		console.error("Error When fetching current user profile", error);
		notFound();
	}

	if (!data) {
		console.error("No data found for current user profile");
		notFound();
	}

	return data;
});

export const fetchProfileById = cache(async (id: string) => {
	const { data, error } = await ProfileService.getById(id);
	if (error) {
		console.error("Error When fetching profile by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for profile with id: " + id);
		notFound();
	}

	return data;
});
