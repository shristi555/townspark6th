import * as z from "zod";

export const IMAGE_MB = 1024 * 1024;

export const IMAGE_CONFIG = Object.freeze({
	maxInputSizeMB: Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB) || 20,
	maxCompressedSizeMB: 5,
	maxDimension: 1920,
	thumbnailMaxDimension: 192,
	defaultMaxFiles: Number(process.env.NEXT_PUBLIC_MAX_MULTIPLE_IMAGES) || 10,
	concurrency: 4,
	jpegQuality: 0.85,
	webMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"] as const,
	heicMimeTypes: [
		"image/heic",
		"image/heif",
		"image/heic-sequence",
		"image/heif-sequence",
	] as const,
});

export const ACCEPTED_INPUT_MIMES = [
	...IMAGE_CONFIG.webMimeTypes,
	...IMAGE_CONFIG.heicMimeTypes,
] as const;

/** Value for native `<input type="file" accept={...} />` */
export const INPUT_ACCEPT_ATTR = [
	...IMAGE_CONFIG.webMimeTypes,
	...IMAGE_CONFIG.heicMimeTypes,
	".heic",
	".heif",
].join(",");

const HEIC_EXT_RE = /\.(heic|heif)$/i;
const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "mif1", "msf1"]);

export interface ImageUpdate {
	removedKeys: string[];
	newImages: File[];
}

export function isImageUpdate(value: unknown): value is ImageUpdate {
	if (typeof value !== "object" || value === null) return false;
	if (!("removedKeys" in value) || !("newImages" in value)) return false;
	const { removedKeys, newImages } = value;
	return (
		Array.isArray(removedKeys) &&
		removedKeys.every((k): k is string => typeof k === "string") &&
		Array.isArray(newImages) &&
		newImages.every((f): f is File => f instanceof File)
	);
}

/**
 * Zero-dependency HEIC detection via extension, MIME, and 12-byte ISO BMFF magic header.
 */
export async function isHeicFile(file: File): Promise<boolean> {
	if (
		(IMAGE_CONFIG.heicMimeTypes as readonly string[]).includes(file.type) ||
		HEIC_EXT_RE.test(file.name)
	) {
		return true;
	}

	// Fallback for renamed/stripped-MIME files: inspect bytes 4..12 ("ftyp" + brand)
	try {
		const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
		if (header.length < 12) return false;
		const box = String.fromCharCode(...header.subarray(4, 8));
		const brand = String.fromCharCode(...header.subarray(8, 12));
		return box === "ftyp" && HEIC_BRANDS.has(brand);
	} catch {
		return false;
	}
}

export interface RawImageSchemaOptions {
	maxInputSizeMB?: number;
	maxCompressedSizeMB?: number;
	skipCompression?: boolean;
}

/**
 * Validates raw user-selected files BEFORE HEIC conversion/compression.
 * Async refine supports browsers that strip MIME types or rename .heic files,
 * and caps uncompressed GIFs at `maxCompressedSizeMB` so they never pass selection
 * only to fail final submission.
 */
export function createRawImageSchema(options: RawImageSchemaOptions = {}) {
	const {
		maxInputSizeMB = IMAGE_CONFIG.maxInputSizeMB,
		maxCompressedSizeMB = IMAGE_CONFIG.maxCompressedSizeMB,
		skipCompression = false,
	} = options;

	return z
		.file()
		.min(1, "File is empty.")
		.max(maxInputSizeMB * IMAGE_MB, `Image must be smaller than ${maxInputSizeMB}MB.`)
		.refine(
			async (file) =>
				(ACCEPTED_INPUT_MIMES as readonly string[]).includes(file.type) ||
				(await isHeicFile(file)),
			"Unsupported format. Use JPG, PNG, WEBP, GIF, AVIF, or HEIC.",
		)
		.refine(
			(file) =>
				skipCompression ||
				file.type !== "image/gif" ||
				file.size <= maxCompressedSizeMB * IMAGE_MB,
			`GIF images cannot be compressed and must be within ${maxCompressedSizeMB}MB.`,
		);
}

/**
 * Validates final compressed File(s) for React Hook Form + zodResolver.
 */
export function createProcessedImageSchema(maxSizeMB: number = IMAGE_CONFIG.maxCompressedSizeMB) {
	return z
		.file()
		.min(1, "Image is required.")
		.max(maxSizeMB * IMAGE_MB, `Compressed image must be within ${maxSizeMB}MB.`)
		.mime([...IMAGE_CONFIG.webMimeTypes], "Final image must be JPG, PNG, WEBP, GIF, or AVIF.");
}

export interface ImageUpdateSchemaOptions {
	maxCompressedSizeMB?: number;
	maxNewImages?: number;
}

/**
 * Validates `ImageUpdate` payloads (`{ removedKeys, newImages }`) for edit forms.
 */
export function createImageUpdateSchema(options: ImageUpdateSchemaOptions = {}) {
	const { maxCompressedSizeMB = IMAGE_CONFIG.maxCompressedSizeMB, maxNewImages } = options;

	const baseNewImages = z.array(createProcessedImageSchema(maxCompressedSizeMB));
	const newImages =
		maxNewImages !== undefined
			? baseNewImages.max(maxNewImages, `You can upload at most ${maxNewImages} new images.`)
			: baseNewImages;

	return z.object({
		removedKeys: z.array(z.string()),
		newImages,
	});
}
