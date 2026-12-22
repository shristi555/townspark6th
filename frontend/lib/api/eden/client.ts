import { BACKEND_URL } from "@/lib/const";
import { type Treaty, treaty } from "@elysia/eden";

export const edenClient: Treaty.Create<App> = treaty<App>(BACKEND_URL, {
	fetch: {
		credentials: "include", // Ensures cookies are sent in cross-origin setups
	},
});

export type AppEden = typeof edenClient;
