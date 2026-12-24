import { t } from "elysia";

import { cleanFor } from "./cleanup_utils";

const POSSIBLE_IMAGE_MIMES = [
	// Standard Web & Modern Camera Formats
	"image/jpeg",
	"image/jpg", // Non-standard alias occasionally sent by older Android/browsers
	"image/pjpeg", // Progressive JPEG MIME sent by some Windows browsers
	"image/png", // Screenshots & lossless captures
	"image/webp", // Android camera saves & web downloads
	"image/avif", // Newer Android/iOS HDR & next-gen captures

	// Apple & Modern Mobile HEIF Containers
	"image/heic", // Default iPhone/iPad camera format
	"image/heif", // Standard High Efficiency Image Format
	"image/heic-sequence", // iOS Live Photos / burst sequences
	"image/heif-sequence", // HEIF burst sequences

	/// all below are intentionally commented out, indicating they are not supported by the backend anymore

	// Pro Camera, Uncompressed & Legacy Device Formats
	// "image/tiff", // Pro camera exports & high-res scans
	// "image/x-adobe-dng", // Android "Pro" mode & iPhone ProRAW (.dng)
	// "image/bmp", // Windows screenshots & legacy devices
	// "image/x-ms-bmp", // Legacy Windows BMP alias

	// Next-Gen / Emerging Device Formats
	// "image/jxl", // JPEG XL (supported on newer Apple/Android hardware)
	// "image/jp2", // JPEG 2000 (legacy digital cameras & medical/archival imaging)
] as const;

const MAX_IMAGE_SIZE_IN_BYTES = process.env.MAX_IMAGE_SIZE_MB
	? parseInt(process.env.MAX_IMAGE_SIZE_MB) * 1024 * 1024
	: 10 * 1024 * 1024; // default to 10Mb if not given

export function imageInsert(forItem: string) {
	const forWhat = cleanFor(forItem);
	return t.File({
		description: `The image file for ${forWhat}`,
		maxSize: MAX_IMAGE_SIZE_IN_BYTES,
		"x-allowedTypes": POSSIBLE_IMAGE_MIMES,
		"x-max-file-size": MAX_IMAGE_SIZE_IN_BYTES,
	});
}

export function multipleImageInsert(forItem: string, minimum: number = 1) {
	const forWhat = cleanFor(forItem);
	return t.Array(imageInsert(forWhat), {
		description: `The image file for ${forWhat}`,
		maxItems: 10,
		minItems: minimum,
		error: `At least ${minimum} images are required`,
	});
}

export function imageSelect(forItem: string) {
	const forWhat = cleanFor(forItem);

	return t.String({
		description: `The storageKey (bucket key) of the image for ${forWhat}, relative to cdn/public bucket`,
		examples: ["users/avatars/EPvaypXnZYNE7oEeLUsnDi6j8wZIWK2GXDEZeMOtrOU=.webp"],
	});
}

export function multipleImageSelect(forItem: string, minimum: number = 1) {
	const selectSchema = imageSelect(forItem);
	return t.Array(selectSchema, {
		description: `Array of storageKeys (bucket keys) of the images for ${cleanFor(forItem)}, relative to cdn/public bucket`,
		error: `At least ${minimum} images are required`,
		minContains: minimum,
	});
}
