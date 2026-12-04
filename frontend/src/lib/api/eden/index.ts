import { type Treaty } from "@elysia/eden";

import { type AppEden, edenClient } from "./client";

export async function getEden(): Promise<AppEden> {
	if (typeof window === "undefined") {
		// DYNAMIC IMPORT: The bundler will not force this into the client payload
		const { getServerEden } = await import("./server");
		return await getServerEden();
	}

	return edenClient;
}

export function encodeNormalBackendError(error: string | undefined): BackendErrorFormat {
	return {
		message: error ?? "An unexpected error occurred. Please try again.",
		validationErrors: [], // never undefined or null
	};
}

type EdenError = {
	status: number;
	value: BackendErrorFormat | null;
} | null;

export function decodeEdenError(error: EdenError): BackendErrorFormat | null {
	return error?.value ?? null;
}

export type EdenResponseFormat<TData> = {
	status?: number;
	data: TData | null;
	error: BackendErrorFormat | null;
};

export type EdenSuccessResponseFormat<TData> = {
	status?: number;
	data: TData;
	error: BackendErrorFormat | null;
};

export type EdenSuccessResponse<TData> = {
	status?: number;
	data: TData;
	error: null;
};

export type EdenErrorResponse = {
	status?: number;
	data: null;
	error: BackendErrorFormat;
};

export type EdenResponse_<TData> = EdenSuccessResponse<TData> | EdenErrorResponse;

export type TreatyResponse<TData> = Treaty.TreatyResponse<{
	400: BackendErrorFormat;
	401: BackendErrorFormat;
	403: BackendErrorFormat;
	404: BackendErrorFormat;
	409: BackendErrorFormat;
	422: BackendErrorFormat;
	429: BackendErrorFormat;
	500: BackendErrorFormat;
	502: BackendErrorFormat;
	200: TData;
}>;

// 1. Define the clean return shape as a discriminated union
export type UnwrappedEdenResponse<TData, TError = BackendErrorFormat> =
	| {
			data: TData;
			error: null;
			status: number;
	  }
	| {
			data: null;
			error: TError;
			status: number;
	  };

// 2. Helper type to extract the unwrapped data type from any Eden response
export type ExtractEdenData<T> = T extends { data: infer D; error: null } ? D : never;

// 3. Helper type to extract the error.value union from any Eden response
export type ExtractEdenError<T> = T extends {
	data: null;
	error: { value: infer V } | null;
}
	? V
	: BackendErrorFormat;

// 4. The reusable, typesafe decoder function
export function unwrapEden<
	TResponse extends {
		data: unknown;
		error: { status: unknown; value: unknown } | null;
		status: number;
	},
>(
	result: TResponse,
): UnwrappedEdenResponse<ExtractEdenData<TResponse>, ExtractEdenError<TResponse>> {
	if (result.error !== null) {
		return {
			data: null,
			error: result.error.value as ExtractEdenError<TResponse>,
			status: result.status,
		};
	}

	return {
		data: result.data as ExtractEdenData<TResponse>,
		error: null,
		status: result.status,
	};
}
