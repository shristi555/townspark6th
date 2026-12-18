// oxlint-disable typescript/no-unsafe-assignment
import { afterAll, expect, describe as group, test } from "bun:test";

import { StatusMap } from "elysia";

import { authResponseSchema, type SignupBody } from "@/auth/typebox-types";
import { app } from "@/index";

import { deleteUserByEmail } from "../utils/db_utils";
import {
	buildMultiPartRequest,
	buildTestImageFile,
	getCookieValue,
	testResponseType,
} from "../utils/utils";

function generateRandomEmail(): string {
	const randomString = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
	return `${randomString}@example.com`;
}

const allocatedEmail = generateRandomEmail();

/// each request must be request / Response classes to test an Elysia server.
group("Test the login and signup", () => {
	afterAll(async () => {
		await deleteUserByEmail(allocatedEmail);
		console.log(`Deleted user with email: ${allocatedEmail}`);
	});

	test("Should fail to signup with wrong credentials", async () => {
		const wrongCredentials: SignupBody = {
			email: "abcd",
			image: await buildTestImageFile(),
			name: "John Doe",
			password: "asdfghjkl;'",
		};

		process.env.LOG_VALIDATION_ERRORS = "false"; // disable logging for this test

		const request = buildMultiPartRequest("/auth/signup", wrongCredentials);

		const response = await app.handle(request);

		expect(
			response.status,
			"Expected status code 422 because the email is unprocessable.",
		).toBe(StatusMap["Unprocessable Content"]);
	});

	test("Should signup with correct credentials", async () => {
		const correctCredentials: SignupBody = {
			email: allocatedEmail,
			name: "John Doe",
			password: "P@ssw0rd123",
			image: await buildTestImageFile(),
		};

		const request = buildMultiPartRequest("/auth/signup", correctCredentials);

		const response = await app.handle(request);

		expect(response.status, "Expected status code 200").toBe(200);

		// the better-auth.session_token must bee set in the response cookies
		const sessionToken = getCookieValue(response, "better-auth.session_token");

		expect(sessionToken).toBeDefined();

		const typeMatches = await testResponseType(response, authResponseSchema);
		// check the response body
		expect(typeMatches).toBe(true);
	});

	test("should return Unprocessable Entity if User already exists.", async () => {
		const correctCredentials: SignupBody = {
			email: allocatedEmail,
			name: "John Doe",
			password: "P@ssw0rd123",
			image: await buildTestImageFile(),
		};

		const request = buildMultiPartRequest("/auth/signup", correctCredentials);
		const response = await app.handle(request);

		expect(response.status).toBe(StatusMap["Unprocessable Content"]);
	});

	test("Should be unprocessable if the image is not provided", async () => {
		const correctCredentials: SignupBody = {
			email: generateRandomEmail(),
			name: "John Doe",
			password: "P@ssw0rd123",
			image: undefined as any, // intentionally set to undefined to test the validation
		};

		const request = buildMultiPartRequest("/auth/signup", correctCredentials);
		const response = await app.handle(request);

		expect(response.status).toBe(StatusMap["Unprocessable Content"]);
	});
});
