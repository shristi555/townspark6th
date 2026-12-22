import Image, { type ImageProps } from "next/image";

import { getImageUrl } from "@/lib/image/get-image-url";

// helper for the autocomplete in IDE
type StrictOmit<T, K extends keyof T> = Omit<T, K>;

/**
 * The pre defined size presets for the image
 *
 * ### Features
 * - The server outputs a full srcset (640w, 750w, 1080w, etc.) during SSR.
 * - The browser picks the exact resolution for the container width and device pixel ratio (1x/2x/3x)—zero blurriness and zero client JS.
 * - Lazy loading stays on by default.
 *
 *
 */
const SIZE_PRESETS = {
	/** Full-width hero banners */
	hero: "100vw",
	/** Responsive card grids (1 col mobile, 2 col tablet, 3+ col desktop) */
	card: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
	/** Medium content / detail views */
	content: "(max-width: 768px) 100vw, 768px",
	/** Small thumbnails / avatars */
	thumbnail: "128px",
} as const;
export type ImageSizePreset = keyof typeof SIZE_PRESETS;

export type AppImageProps = StrictOmit<ImageProps, "src" | "alt"> & {
	/**
	 * The asset source or the storage key of the image
	 *
	 * ### Features
	 * - can have any absolute url starting from http or https
	 * - if not start from http or https then it is considered as storage key if no isAsset is true
	 * - if isAsset is true then it is considered as asset
	 *
	 * ### What is Asset Image ?
	 * Asset image is the image bundled in the public dir of the frontend itself
	 * Next js serves them directly,
	 *
	 */
	src: string;
	alt?: string | null;

	/**
	 * @abstract
	 * Asset image is the image bundled in the public dir of the frontend itself
	 * Next js serves them directly,
	 */
	isAsset?: boolean;
	/** Hint for browser srcset selection when width/height are omitted */
	sizePreset?: ImageSizePreset;
};

export function AppImage({
	src,
	alt,
	priority = false,
	loading,
	isAsset = false,
	decoding = "async",
	height,
	width,
	fill,
	sizes,
	sizePreset = "card",
	...props
}: AppImageProps) {
	const validUrl = isAsset ? src : getImageUrl(src);

	const hasExplicitDimensions = width !== undefined && height !== undefined;
	const shouldFill = fill ?? !hasExplicitDimensions;

	// Prevents Next.js from defaulting `sizes` to `100vw` (which wastes bandwidth on cards)
	const resolvedSizes = sizes ?? (shouldFill ? SIZE_PRESETS[sizePreset] : undefined);

	return (
		<Image
			src={validUrl}
			alt={alt ?? ""}
			priority={priority}
			loading={priority ? undefined : (loading ?? "lazy")}
			decoding={decoding}
			sizes={resolvedSizes}
			{...(shouldFill ? { fill: true } : { width, height })}
			{...props}
		/>
	);
}
