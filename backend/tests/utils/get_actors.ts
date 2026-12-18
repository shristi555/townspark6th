import { db } from "@database/db";
import { user } from "@database/tables";
import { eq } from "drizzle-orm";

import type { SignupBody } from "@/auth/typebox-types";
import type { PossibleAuthRole } from "@/auth/user_class";
import { app } from "@/index";

import { ensureUserEmailAvailable } from "./db_utils";
import { buildMultiPartRequest, buildTestImageFile } from "./utils";

export type TestActor = {
	userId: string;
	email: string;
	name: string;
	role: PossibleAuthRole;
	cookieHeader: string;
	request: (path: string, init?: RequestInit) => Promise<Response>;
	json: <T = unknown>(
		path: string,
		method: "GET" | "POST" | "PATCH" | "DELETE",
		body?: unknown,
	) => Promise<{ status: number; data: T }>;
	multipart: <T = unknown>(
		path: string,
		method: "POST" | "PATCH",
		fields: Record<string, unknown>,
	) => Promise<{ status: number; data: T }>;
};

export function extractCookieHeader(response: Response): string {
	const setCookies = response.headers.getSetCookie?.() ?? [];
	const pairs: string[] = [];
	for (const raw of setCookies) {
		const pair = raw.split(";")[0]?.trim();
		if (pair) pairs.push(pair);
	}
	return pairs.join("; ");
}

export function buildMultipartFormData(fields: Record<string, unknown>): FormData {
	const formData = new FormData();
	for (const [key, value] of Object.entries(fields)) {
		if (value === undefined || value === null) continue;
		if (Array.isArray(value)) {
			for (const item of value) {
				if (item instanceof File || item instanceof Blob) {
					formData.append(key, item);
				} else {
					formData.append(key, String(item));
				}
			}
		} else if (value instanceof File || value instanceof Blob) {
			formData.append(key, value);
		} else if (value instanceof Date) {
			formData.append(key, value.toISOString());
		} else {
			formData.append(key, String(value));
		}
	}
	return formData;
}

export async function createTestActor(
	role: PossibleAuthRole,
	uniqueTag: string,
): Promise<TestActor> {
	const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
	const email = `${uniqueTag}.${role}.${suffix}@townspark.test`;
	const name = `${role} ${uniqueTag}`;
	const password = "TestPassword123!";
	const image = await buildTestImageFile();

	await ensureUserEmailAvailable(email);

	const signupBody: SignupBody = { email, name, password, image };
	const signupReq = buildMultiPartRequest("/auth/signup", signupBody);
	const signupRes = await app.handle(signupReq);

	if (signupRes.status !== 200) {
		const errText = await signupRes.text();
		throw new Error(`Failed to signup test actor (${email}): ${signupRes.status} ${errText}`);
	}

	const cookieHeader = extractCookieHeader(signupRes);
	const signupData = (await signupRes.json()) as { user: { id: string } };
	const userId = signupData.user.id;

	if (role !== "citizen") {
		await db.update(user).set({ role }).where(eq(user.id, userId));
	}

	const request = (path: string, init: RequestInit = {}) => {
		const headers = new Headers(init.headers);
		if (cookieHeader) {
			headers.set("Cookie", cookieHeader);
		}
		return app.handle(new Request(`http://localhost${path}`, { ...init, headers }));
	};

	const json = async <T = unknown>(
		path: string,
		method: "GET" | "POST" | "PATCH" | "DELETE",
		body?: unknown,
	): Promise<{ status: number; data: T }> => {
		const headers: Record<string, string> = {};
		let serializedBody: string | undefined;
		if (body !== undefined) {
			headers["Content-Type"] = "application/json";
			serializedBody = JSON.stringify(body);
		}
		const res = await request(path, { method, headers, body: serializedBody });
		const data = (await res.json()) as T;
		return { status: res.status, data };
	};

	const multipart = async <T = unknown>(
		path: string,
		method: "POST" | "PATCH",
		fields: Record<string, unknown>,
	): Promise<{ status: number; data: T }> => {
		const formData = buildMultipartFormData(fields);
		const res = await request(path, { method, body: formData });
		const data = (await res.json()) as T;
		return { status: res.status, data };
	};

	return {
		userId,
		email,
		name,
		role,
		cookieHeader,
		request,
		json,
		multipart,
	};
}

export async function guestJson<T = unknown>(
	path: string,
	method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
	body?: unknown,
): Promise<{ status: number; data: T }> {
	const headers: Record<string, string> = {};
	let serializedBody: string | undefined;
	if (body !== undefined) {
		headers["Content-Type"] = "application/json";
		serializedBody = JSON.stringify(body);
	}
	const res = await app.handle(
		new Request(`http://localhost${path}`, { method, headers, body: serializedBody }),
	);
	const data = (await res.json()) as T;
	return { status: res.status, data };
}
