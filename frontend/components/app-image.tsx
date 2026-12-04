import { getImageUrl, getVaultUrl } from "@api/images/get-image-url";
import Image, { type ImageProps } from "next/image";

export interface AppImageProps extends Omit<ImageProps, "src"> {
	src?: string | null;
	isVault?: boolean;
}

export function AppImage({
	src,
	alt,
	className,
	isVault = false,
	priority = false,
	loading,
	decoding = "async",
	unoptimized,
	crossOrigin,
	...props
}: AppImageProps) {
	const validUrl = isVault ? getVaultUrl(src) : getImageUrl(src);

	return (
		<Image
			src={validUrl}
			alt={alt || "Image"}
			className={className}
			priority={priority}
			loading={priority ? undefined : (loading ?? "lazy")}
			decoding={decoding}
			unoptimized={unoptimized ?? isVault}
			crossOrigin={crossOrigin ?? (isVault ? "use-credentials" : undefined)}
			{...props}
		/>
	);
}
