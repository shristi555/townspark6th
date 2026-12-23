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
	value: BackendErrorFormat;
} | null;

export function decodeEdenError(error: EdenError): BackendErrorFormat | null {
	return error?.value ?? null;
}

export type EdenResponseFormat<TData> = {
	status?: number;
	data: TData | null;
	error: EdenError;
};

async function test(id: string) {
	const eden = await getEden();
}
