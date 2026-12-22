import type { CSSProperties } from "react";

import { AppImage, type ImageSizePreset } from "../image/app-image";

import "./carousel.css";

interface SsrCarouselProps {
	images: string[];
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
	autoPlay = true,
	intervalSeconds = 4,
	priorityFirst = false,
	sizePreset = "content",
	aspectClassName = "aspect-[16/10]",
	className = "",
}: SsrCarouselProps) {
	if (images.length === 0) return null;

	// Single image fast-path: no track, no dots, no buttons, no snapper
	if (images.length === 1) {
		const [only] = images;
		return (
			<figure
				className={`relative w-full overflow-hidden rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container ${aspectClassName} ${className}`}>
				<AppImage
					src={only!}
					alt={only}
					isAsset={true} // true for now in dev preview
					sizePreset={sizePreset}
					priority={priorityFirst}
					className="object-cover"
				/>
			</figure>
		);
	}

	const trackStyle: CarouselStyle = {
		"--carousel-rewind": `${-(images.length - 1) * 100}%`,
		"--carousel-duration": `${intervalSeconds}s`,
	};

	return (
		<section
			aria-roledescription="carousel"
			aria-label="Image carousel"
			className={`ssr-carousel-root w-full text-light-primary dark:text-dark-primary ${className}`}>
			<ol
				style={trackStyle}
				data-autoplay={autoPlay ? "true" : "false"}
				tabIndex={0}
				className="ssr-carousel-track rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
				{images.map((image, index) => (
					<li
						key={image}
						aria-roledescription="slide"
						aria-label={`${index + 1} of ${images.length}`}
						className="ssr-carousel-slide">
						<div className="ssr-carousel-snapper" aria-hidden="true" />
						<figure className={`relative w-full overflow-hidden ${aspectClassName}`}>
							<AppImage
								src={image}
								alt={image}
								isAsset={true}
								sizePreset={sizePreset}
								priority={priorityFirst && index === 0}
								className="object-cover"
							/>
						</figure>
					</li>
				))}
			</ol>
		</section>
	);
}
