import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { IssueService } from "@/features/issues/service";
import { mediaRoutes, normalizeStorageKey } from "@/storage/routes";
import {
	PrivateImageStorageService,
	PublicImageStorageService,
	publicImageStorage,
} from "@/storage/storage_service";

describe("BaseService public S3 storage and wildcard media routes", () => {
	let existsSpy: ReturnType<typeof spyOn> | undefined;

	afterEach(() => {
		existsSpy?.mockRestore();
		existsSpy = undefined;
	});

	test("IssueService extends PublicImageStorageService (not PrivateImageStorageService)", () => {
		expect(IssueService).toBeInstanceOf(PublicImageStorageService);
		expect(IssueService).not.toBeInstanceOf(PrivateImageStorageService);
	});

	test("normalizeStorageKey accepts nested keys and rejects invalid/traversal paths", () => {
		expect(normalizeStorageKey("issues/abc.webp")).toBe("issues/abc.webp");
		expect(normalizeStorageKey("a/b/c.webp")).toBe("a/b/c.webp");
		expect(normalizeStorageKey("single.webp")).toBe("single.webp");
		expect(normalizeStorageKey("issues%2Fabc.webp")).toBe("issues/abc.webp");
		expect(normalizeStorageKey("/issues//abc.webp/")).toBe("issues/abc.webp");

		expect(normalizeStorageKey("")).toBeNull();
		expect(normalizeStorageKey("/")).toBeNull();
		expect(normalizeStorageKey("../secret.webp")).toBeNull();
		expect(normalizeStorageKey("issues/../secret.webp")).toBeNull();
		expect(normalizeStorageKey("issues/./abc.webp")).toBeNull();
		expect(normalizeStorageKey("%E0%A4%A")).toBeNull();
	});

	test("GET /media/public/* redirects to CDN for nested storage keys when file exists", async () => {
		existsSpy = spyOn(publicImageStorage, "exists").mockResolvedValue(true);

		const res = await mediaRoutes.handle(
			new Request("http://localhost/media/public/issues/abc123.webp"),
		);

		expect(res.status).toBe(307);
		expect(existsSpy).toHaveBeenCalledWith("issues/abc123.webp");
		const location = res.headers.get("location");
		expect(location).toBeTruthy();
		expect(location?.endsWith("/issues/abc123.webp")).toBe(true);
		expect(location?.includes("//issues/")).toBe(false);
	});

	test("GET /media/public/* redirects for single-segment keys", async () => {
		existsSpy = spyOn(publicImageStorage, "exists").mockResolvedValue(true);

		const res = await mediaRoutes.handle(
			new Request("http://localhost/media/public/single.webp"),
		);

		expect(res.status).toBe(307);
		expect(existsSpy).toHaveBeenCalledWith("single.webp");
		expect(res.headers.get("location")?.endsWith("/single.webp")).toBe(true);
	});

	test("GET /media/public/* returns 404 when nested file does not exist", async () => {
		existsSpy = spyOn(publicImageStorage, "exists").mockResolvedValue(false);

		const res = await mediaRoutes.handle(
			new Request("http://localhost/media/public/issues/missing.webp"),
		);

		expect(res.status).toBe(404);
		expect(existsSpy).toHaveBeenCalledWith("issues/missing.webp");
	});

	test("GET /media/public/* returns 400 for path traversal keys without querying S3", async () => {
		existsSpy = spyOn(publicImageStorage, "exists").mockResolvedValue(true);

		const res = await mediaRoutes.handle(
			new Request("http://localhost/media/public/issues/..%2Fsecret.webp"),
		);

		expect(res.status).toBe(400);
		expect(existsSpy).not.toHaveBeenCalled();
	});
});
