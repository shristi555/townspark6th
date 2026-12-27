import { expect } from "bun:test";

import { type ToggleLikeResponse, toggleLikeResponseSchema } from "@schemas/issue_like_models";
import { paginationMetaSchema } from "@schemas/utility_types";
import type { TSchema } from "@sinclair/typebox";
import type { StatusMap } from "elysia";

import {
	type MatcherResult,
	checkHaveCookie,
	checkSatisfy,
	checkSchema,
	checkStatus,
} from "./matchers";

export type PossibleStatuses = keyof typeof StatusMap;
export type StatusInput = PossibleStatuses | number;

export type EdenResponse = {
	data: unknown;
	error: unknown;
	status: number;
};

const format = (val: unknown): string => JSON.stringify(val, null, 2);

const ok = (negatedMsg: () => string): MatcherResult => ({ pass: true, message: negatedMsg });
const fail = (msg: () => string): MatcherResult => ({ pass: false, message: msg });

const isRecord = (val: unknown): val is Record<string, unknown> =>
	typeof val === "object" && val !== null;

const isEdenResponse = (val: unknown): val is EdenResponse =>
	isRecord(val) && typeof val.status === "number" && "data" in val && "error" in val;

function checkSuccessful(received: unknown, schema: TSchema, status?: StatusInput): MatcherResult {
	if (!isEdenResponse(received)) {
		return fail(() => `expected an EdenResponse, but received:\n${format(received)}`);
	}

	if (received.error !== null && received.error !== undefined) {
		return fail(
			() =>
				`expected no error on successful response (status ${received.status}), but found:\n${format(received.error)}`,
		);
	}

	if (status !== undefined) {
		const statusCheck = checkStatus(received.status, status);
		if (!statusCheck.pass) return statusCheck;
	} else if (received.status < 200 || received.status >= 300) {
		return fail(() => `expected 2xx status, but received ${received.status}`);
	}

	return checkSchema(received.data, schema);
}

function checkSearchData(
	received: unknown,
	schema: TSchema,
	status: StatusInput = 200,
): MatcherResult {
	const successCheck = checkSuccessful(received, schema, status);
	if (!successCheck.pass) return successCheck;

	// Narrowed safely because checkSuccessful already verified EdenResponse
	const payload = (received as EdenResponse).data;

	if (!isRecord(payload) || !("meta" in payload)) {
		return fail(
			() =>
				`expected search response data to include "meta", but received:\n${format(payload)}`,
		);
	}

	if ("data" in payload && !Array.isArray(payload.data)) {
		return fail(
			() =>
				`expected search response data.data to be an array, but received:\n${format(payload.data)}`,
		);
	}

	const metaCheck = checkSchema(payload.meta, paginationMetaSchema);
	if (!metaCheck.pass) return metaCheck;

	return ok(
		() => `expected response not to be valid search data, but it passed:\n${format(payload)}`,
	);
}

function checkFailure(received: unknown, status?: StatusInput): MatcherResult {
	if (!isEdenResponse(received)) {
		return fail(() => `expected an EdenResponse, but received:\n${format(received)}`);
	}

	if (status !== undefined) {
		const statusCheck = checkStatus(received.status, status);
		if (!statusCheck.pass) return statusCheck;
	} else if (received.status < 400 || received.status >= 500) {
		return fail(
			() =>
				`expected a 4xx client failure status (5xx fails this check), but received ${received.status}`,
		);
	}

	if (received.error === null || received.error === undefined) {
		return fail(
			() =>
				`expected a non-nullish error on failure response (status ${received.status}), but error was ${format(received.error)}`,
		);
	}

	return ok(
		() =>
			`expected response not to be a failure, but received status ${received.status} with error:\n${format(received.error)}`,
	);
}

type NumberExpectations = {
	greaterThan?: number;
	lessThanOrEqual?: number;
	exactly?: number;
	lessThan?: number;
	greaterThanOrEqual?: number;
};

type ToggleLikeResponseExpectations = {
	isLiked: boolean;
	newLikeCount: NumberExpectations;
};

function checkNumberExpectation(actual: number, expectations: NumberExpectations): MatcherResult {
	if (expectations.exactly !== undefined && actual !== expectations.exactly) {
		return fail(
			() => `expected number to be exactly ${expectations.exactly}, but received ${actual}`,
		);
	}

	if (expectations.greaterThan !== undefined && actual <= expectations.greaterThan) {
		return fail(
			() =>
				`expected number to be greater than ${expectations.greaterThan}, but received ${actual}`,
		);
	}

	if (expectations.lessThanOrEqual !== undefined && actual > expectations.lessThanOrEqual) {
		return fail(
			() =>
				`expected number to be less than or equal to ${expectations.lessThanOrEqual}, but received ${actual}`,
		);
	}

	if (expectations.lessThan !== undefined && actual >= expectations.lessThan) {
		return fail(
			() =>
				`expected number to be less than ${expectations.lessThan}, but received ${actual}`,
		);
	}

	if (expectations.greaterThanOrEqual !== undefined && actual < expectations.greaterThanOrEqual) {
		return fail(
			() =>
				`expected number to be greater than or equal to ${expectations.greaterThanOrEqual}, but received ${actual}`,
		);
	}

	return ok(() => `expected number not to meet expectations, but it passed: ${actual}`);
}

function checkLikeResponse(
	recieved: unknown,
	expectations: ToggleLikeResponseExpectations,
	status: StatusInput = 200,
): MatcherResult {
	const successCheck = checkSuccessful(recieved, toggleLikeResponseSchema, status);
	if (!successCheck.pass) return successCheck;

	// Narrowed safely because checkSuccessful already verified EdenResponse
	const payload = (recieved as EdenResponse).data as ToggleLikeResponse;

	if (payload.isLiked !== expectations.isLiked) {
		return fail(
			() => `expected isLiked to be ${expectations.isLiked}, but received ${payload.isLiked}`,
		);
	}

	const likeCountCheck = checkNumberExpectation(payload.newLikeCount, expectations.newLikeCount);
	if (!likeCountCheck.pass) return likeCountCheck;

	return ok(
		() =>
			`expected ToggleLikeResponse not to meet expectations, but it passed:\n${format(payload)}`,
	);
}

expect.extend({
	toBeSuccessful: checkSuccessful,
	toBeSearchData: checkSearchData,
	toBeFailure: checkFailure,
	toHaveCookie: checkHaveCookie,
	toSatisfy: checkSatisfy,
	toBeLikeResponse: checkLikeResponse,
});
