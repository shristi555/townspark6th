import { treaty } from "@elysia/eden";

import { BACKEND_URL } from "@/lib/const";

import type { AppEden } from "./client";

const INTERNAL_BACKEND_URL = process.env.INTERNAL_BACKEND_URL;

export async function getServerEden(): Promise<AppEden> {
	const { cookies, headers } = await import("next/headers");
	const cookieStore = await cookies();
	const headerStore = await headers();

	return treaty<App>(INTERNAL_BACKEND_URL ?? BACKEND_URL, {
		headers: {
			Connection: "close",
			cookie: cookieStore.toString(),
			"x-forwarded-for": headerStore.get("x-forwarded-for") ?? "",
			"user-agent": headerStore.get("user-agent") ?? "",
		},
	});
}
