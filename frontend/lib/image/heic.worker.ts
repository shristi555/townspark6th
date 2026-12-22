/// <reference lib="webworker" />

interface WorkerRequest {
	id: number;
	file: File;
	quality: number;
	maxDimension: number;
}

interface WorkerResponse {
	id: number;
	blob?: Blob;
	/** True when already resized to maxDimension and JPEG-encoded in a single pass */
	resized?: boolean;
	error?: string;
}

/**
 * Resizes an ImageBitmap to fit within `maxDimension` and hardware-encodes JPEG
 * via OffscreenCanvas in a single pass.
 */
async function bitmapToResizedJpeg(
	bitmap: ImageBitmap,
	quality: number,
	maxDimension: number,
): Promise<Blob | null> {
	if (typeof OffscreenCanvas === "undefined") return null;

	const longest = Math.max(bitmap.width, bitmap.height);
	const scale = longest > 0 ? Math.min(1, maxDimension / longest) : 1;
	const width = Math.max(1, Math.round(bitmap.width * scale));
	const height = Math.max(1, Math.round(bitmap.height * scale));

	const canvas = new OffscreenCanvas(width, height);
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;

	ctx.drawImage(bitmap, 0, 0, width, height);
	return await canvas.convertToBlob({ type: "image/jpeg", quality });
}

/**
 * Safari/macOS native bypass: decodes HEIC via hardware ImageBitmap + OffscreenCanvas
 * with 0 KB WASM downloaded. Resizes in the same pass to save RAM.
 */
async function tryNativeHeicToJpeg(
	file: File,
	quality: number,
	maxDimension: number,
): Promise<Blob | null> {
	if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas === "undefined") {
		return null;
	}

	let bitmap: ImageBitmap | null = null;
	try {
		bitmap = await createImageBitmap(file);
		return await bitmapToResizedJpeg(bitmap, quality, maxDimension);
	} catch {
		// Non-Safari browser cannot natively decode HEIC -> fall back to WASM
		return null;
	} finally {
		bitmap?.close(); // Immediately free GPU/decoded bitmap memory
	}
}

async function decodeHeicToJpeg(
	file: File,
	quality: number,
	maxDimension: number,
): Promise<{ blob: Blob; resized: boolean }> {
	// 1. Try zero-WASM native decoding first
	const nativeBlob = await tryNativeHeicToJpeg(file, quality, maxDimension);
	if (nativeBlob) {
		return { blob: nativeBlob, resized: true };
	}

	// 2. Fallback: lazy-load WASM decoder only when actually needed
	// Swap "heic-to/next" -> "heic-to/csp" if your CSP forbids 'unsafe-eval'
	const { heicTo } = await import("heic-to/next");

	// Prefer single-pass decode -> ImageBitmap -> OffscreenCanvas resize + hardware JPEG encode
	if (typeof OffscreenCanvas !== "undefined") {
		let bitmap: ImageBitmap | null = null;
		try {
			const rawBitmap: unknown = await heicTo({
				blob: file,
				type: "bitmap",
			});
			if (!(rawBitmap instanceof ImageBitmap)) {
				throw new Error("HEIC decoder returned an unexpected bitmap result.");
			}
			bitmap = rawBitmap;

			const resizedBlob = await bitmapToResizedJpeg(bitmap, quality, maxDimension);
			if (resizedBlob) {
				return { blob: resizedBlob, resized: true };
			}
		} finally {
			bitmap?.close();
		}
	}

	// Fallback when OffscreenCanvas is unavailable
	const converted: unknown = await heicTo({
		blob: file,
		type: "image/jpeg",
		quality,
	});
	if (!(converted instanceof Blob)) {
		throw new Error("HEIC decoder returned an unexpected result.");
	}

	return { blob: converted, resized: false };
}

// Strict FIFO queue: ensures only 1 HEIC decode ever occupies WASM/RGBA memory at a time
const pendingQueue: WorkerRequest[] = [];
let isDraining = false;

async function drainQueue(): Promise<void> {
	if (isDraining) return;
	isDraining = true;

	try {
		while (pendingQueue.length > 0) {
			const job = pendingQueue.shift();
			if (!job) continue;

			let file: File | null = job.file;
			try {
				const result = await decodeHeicToJpeg(file, job.quality, job.maxDimension);
				// Release reference to the raw HEIC chunk immediately before posting back
				file = null;

				const response: WorkerResponse = {
					id: job.id,
					blob: result.blob,
					resized: result.resized,
				};
				self.postMessage(response);
			} catch (err: unknown) {
				file = null;
				const response: WorkerResponse = {
					id: job.id,
					error: err instanceof Error ? err.message : "Failed to decode HEIC image.",
				};
				self.postMessage(response);
			}
		}
	} finally {
		isDraining = false;
	}
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
	pendingQueue.push(event.data);
	void drainQueue();
};
