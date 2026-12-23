import type imageCompressionType from "browser-image-compression";

import { createRawImageSchema, IMAGE_CONFIG, IMAGE_MB, isHeicFile } from "./config";

export interface ProcessImagesOptions {
	maxInputSizeMB?: number;
	maxCompressedSizeMB?: number;
	skipCompression?: boolean;
	signal?: AbortSignal;
}

export interface ProcessImagesResult {
	files: File[];
	errors: string[];
}

interface HeicWorkerResult {
	file: File;
	resized: boolean;
}

let workerReqId = 0;

function toJpegFilename(name: string): string {
	if (/\.(heic|heif)$/i.test(name)) {
		return name.replace(/\.(heic|heif)$/i, ".jpg");
	}
	if (/\.jpe?g$/i.test(name)) {
		return name;
	}
	return `${name}.jpg`;
}

function convertHeicInWorker(
	worker: Worker,
	file: File,
	signal?: AbortSignal,
	onWorkerError?: () => void,
): Promise<HeicWorkerResult> {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(new DOMException("Image processing aborted.", "AbortError"));
			return;
		}

		const id = ++workerReqId;

		const cleanup = () => {
			worker.removeEventListener("message", handleMessage);
			worker.removeEventListener("error", handleError);
			signal?.removeEventListener("abort", handleAbort);
		};

		const handleAbort = () => {
			cleanup();
			reject(new DOMException("Image processing aborted.", "AbortError"));
		};

		const handleMessage = (
			e: MessageEvent<{ id: number; blob?: Blob; resized?: boolean; error?: string }>,
		) => {
			if (e.data.id !== id) return;
			cleanup();
			if (e.data.error || !e.data.blob) {
				reject(new Error(e.data.error || "HEIC conversion failed."));
				return;
			}
			resolve({
				file: new File([e.data.blob], toJpegFilename(file.name), {
					type: "image/jpeg",
					lastModified: Date.now(),
				}),
				resized: Boolean(e.data.resized),
			});
		};

		const handleError = (err: ErrorEvent) => {
			cleanup();
			onWorkerError?.();
			reject(new Error(err.message || "HEIC worker crashed."));
		};

		worker.addEventListener("message", handleMessage);
		worker.addEventListener("error", handleError);
		signal?.addEventListener("abort", handleAbort, { once: true });

		worker.postMessage({
			id,
			file,
			quality: IMAGE_CONFIG.jpegQuality,
			maxDimension: IMAGE_CONFIG.maxDimension,
		});
	});
}

async function runQueueWithConcurrency<T, R>(
	queue: Array<T | undefined>,
	limit: number,
	task: (item: T) => Promise<R>,
	signal?: AbortSignal,
): Promise<Array<R | undefined>> {
	const results: Array<R | undefined> = [];
	let nextIndex = 0;

	async function workerLoop() {
		while (nextIndex < queue.length) {
			if (signal?.aborted) return;
			const i = nextIndex++;
			const item = queue[i];
			// Release queue reference immediately so GC can reclaim raw Files per item
			queue[i] = undefined;
			if (item === undefined) continue;
			results[i] = await task(item);
		}
	}

	const workerCount = Math.min(limit, queue.length);
	await Promise.all(Array.from({ length: workerCount }, () => workerLoop()));
	return results;
}

/**
 * Single source of truth for:
 * 1. Async Zod validation (supports stripped-MIME HEIC + GIF size cap)
 * 2. Conditional single-pass HEIC -> resized JPEG via serialized Web Worker
 * 3. Lazy compression via browser-image-compression (skipped when HEIC already fits)
 */
export async function processImages(
	incoming: readonly File[],
	options: ProcessImagesOptions = {},
): Promise<ProcessImagesResult> {
	const {
		maxInputSizeMB = IMAGE_CONFIG.maxInputSizeMB,
		maxCompressedSizeMB = IMAGE_CONFIG.maxCompressedSizeMB,
		skipCompression = false,
		signal,
	} = options;

	if (signal?.aborted) {
		return { files: [], errors: [] };
	}

	const rawSchema = createRawImageSchema({
		maxInputSizeMB,
		maxCompressedSizeMB,
		skipCompression,
	});
	const queue: Array<File | undefined> = [];
	const errors: string[] = [];

	// 1. Validate with Zod first (fast fail before spawning workers or loading libs)
	for (const file of incoming) {
		if (signal?.aborted) {
			return { files: [], errors: [] };
		}
		const parsed = await rawSchema.safeParseAsync(file);
		if (!parsed.success) {
			const msg = parsed.error.issues[0]?.message ?? "Invalid image file.";
			errors.push(`"${file.name}": ${msg}`);
		} else {
			queue.push(parsed.data);
		}
	}

	if (queue.length === 0 || signal?.aborted) {
		return { files: [], errors };
	}

	// 2. Lazily create a HEIC worker ONLY if at least one file is HEIC
	const heicWorker: { current: Worker | null } = { current: null };
	const resetHeicWorker = () => {
		heicWorker.current?.terminate();
		heicWorker.current = null;
	};
	const getHeicWorker = () => {
		heicWorker.current ??= new Worker(new URL("./heic.worker.ts", import.meta.url), {
			type: "module",
		});
		return heicWorker.current;
	};

	signal?.addEventListener("abort", resetHeicWorker, { once: true });

	// Lazily load compression module once per batch (only if needed)
	let compressFn: typeof imageCompressionType | null = null;
	const getCompressor = async () => {
		if (!compressFn) {
			compressFn = (await import("browser-image-compression")).default;
		}
		return compressFn;
	};

	const maxCompressedBytes = maxCompressedSizeMB * IMAGE_MB;

	try {
		const processed = await runQueueWithConcurrency(
			queue,
			IMAGE_CONFIG.concurrency,
			async (inputFile): Promise<File | null> => {
				// Capture only the filename string so the catch block never retains the raw File
				const fileName = inputFile.name;
				let workingFile: File = inputFile;

				try {
					if (signal?.aborted) return null;

					// Step A: Conditional single-pass HEIC decoding + resize
					if (await isHeicFile(workingFile)) {
						const { file: converted, resized } = await convertHeicInWorker(
							getHeicWorker(),
							workingFile,
							signal,
							resetHeicWorker,
						);
						workingFile = converted;

						// Skip double compression if worker already resized & fits budget
						if (
							skipCompression ||
							(resized && workingFile.size <= maxCompressedBytes)
						) {
							return workingFile;
						}
					}

					if (signal?.aborted) return null;

					// Step B: Compression (skip animated GIFs or explicit opt-out)
					if (skipCompression || workingFile.type === "image/gif") {
						return workingFile;
					}

					const imageCompression = await getCompressor();
					const compressedBlob = await imageCompression(workingFile, {
						maxSizeMB: maxCompressedSizeMB,
						maxWidthOrHeight: IMAGE_CONFIG.maxDimension,
						useWebWorker: true,
						signal,
					});

					return new File([compressedBlob], workingFile.name, {
						type: compressedBlob.type || workingFile.type,
						lastModified: Date.now(),
					});
				} catch (err: unknown) {
					if (signal?.aborted) return null;
					errors.push(
						`"${fileName}": ${err instanceof Error ? err.message : "Processing failed."}`,
					);
					return null;
				}
			},
			signal,
		);

		return {
			files: processed.filter((f): f is File => f instanceof File),
			errors,
		};
	} finally {
		signal?.removeEventListener("abort", resetHeicWorker);
		// Terminate worker immediately after batch to free WASM linear memory (~20-50MB)
		resetHeicWorker();
	}
}
