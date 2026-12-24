import Link from "next/link";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { AppImage, type ImageSizePreset } from "../image/app-image";

import "./carousel.css";

interface SsrCarouselProps {
	images: readonly string[];
	/** Accessible alt text for slide images */
	alt?: string;
	/** Optional destination URL wrapping each slide image */
	href?: string;
	/** Whether images are local /public assets (default false for backend S3 keys) */
	isAsset?: boolean;
	/** Enables the CSS Snapper auto-advance on hover-capable devices */
	autoPlay?: boolean;
	/** Seconds per slide when autoPlay is true */
	intervalSeconds?: number;
	/** Set true only when this carousel is the page's LCP hero */
	priorityFirst?: boolean;
	sizePreset?: ImageSizePreset;
	aspectClassName?: string;
	className?: string;
}

interface CarouselStyle extends CSSProperties {
	"--carousel-rewind": string;
	"--carousel-duration": string;
}

export function SsrCarousel({
	images,
	alt,
	href,
	isAsset = false,
	autoPlay = true,
	intervalSeconds = 4,
	priorityFirst = false,
	sizePreset = "content",
	aspectClassName = "aspect-[16/10]",
	className = "",
}: SsrCarouselProps) {
	const validImages = images.map((src) => src.trim()).filter(Boolean);
	if (validImages.length === 0) return null;

	// Single image fast-path: no track, no dots, no buttons, no snapper
	if (validImages.length === 1) {
		const [only] = validImages;
		const imageNode = (
			<AppImage
				src={only!}
				alt={alt ?? only}
				isAsset={isAsset}
				sizePreset={sizePreset}
				priority={priorityFirst}
				className="object-cover transition-transform duration-200 ease-out group-hover/media:scale-[1.03]"
			/>
		);

		return (
			<figure
				className={cn(
					"group/media relative w-full overflow-hidden rounded-xl border border-border bg-card",
					aspectClassName,
					className,
				)}>
				{href ? (
					<Link
						href={href}
						className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
						{imageNode}
					</Link>
				) : (
					imageNode
				)}
			</figure>
		);
	}

	const trackStyle: CarouselStyle = {
		"--carousel-rewind": `${-(validImages.length - 1) * 100}%`,
		"--carousel-duration": `${intervalSeconds}s`,
	};

	return (
		<section
			aria-roledescription="carousel"
			aria-label={alt ? `${alt} images` : "Image carousel"}
			className={cn("ssr-carousel-root w-full text-primary", className)}>
			<ol
				style={trackStyle}
				data-autoplay={autoPlay ? "true" : "false"}
				tabIndex={0}
				className="ssr-carousel-track rounded-xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				{validImages.map((image, index) => {
					const imageNode = (
						<AppImage
							src={image}
							alt={alt ? `${alt} — photo ${index + 1}` : image}
							isAsset={isAsset}
							sizePreset={sizePreset}
							priority={priorityFirst && index === 0}
							className="object-cover"
						/>
					);

					return (
						<li
							key={`${image}-${index}`}
							aria-roledescription="slide"
							aria-label={`${index + 1} of ${validImages.length}`}
							className="ssr-carousel-slide">
							<div className="ssr-carousel-snapper" aria-hidden="true" />
							<figure
								className={cn("relative w-full overflow-hidden", aspectClassName)}>
								{href ? (
									<Link
										href={href}
										className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
										{imageNode}
									</Link>
								) : (
									imageNode
								)}
							</figure>
						</li>
					);
				})}
			</ol>
		</section>
	);
}
