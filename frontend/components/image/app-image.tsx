import Image, { type ImageProps } from "next/image";

import { getImageUrl } from "@/lib/image/get-image-url";

// helper for the autocomplete in IDE
type StrictOmit<T, K extends keyof T> = Omit<T, K>;

export type AppImageProps = StrictOmit<ImageProps, "src" | "alt"> & {
	src?: string | null;
	alt?: string | null;
};

export function AppImage({
	src,
	alt,
	priority = false,
	loading,
	decoding = "async",
	...props
}: AppImageProps) {
	const validUrl = getImageUrl(src);

	return (
		<Image
			src={validUrl}
			alt={alt ?? "alt-tag-missing-for-image"}
			priority={priority}
			// Automatically lazy loads unless loading="eager" or priority={true} is passed
			loading={priority ? undefined : (loading ?? "lazy")}
			decoding={decoding}
			{...props}
		/>
	);
}
