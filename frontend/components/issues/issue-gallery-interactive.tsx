"use client";

import { useState } from "react";

import { AppImage } from "../image/app-image";

interface IssueGalleryInteractiveProps {
	images: string[];
	className?: string;
}

export function IssueGalleryInteractive({ images, className = "" }: IssueGalleryInteractiveProps) {
	const [activeIndex, setActiveIndex] = useState(0);
	const activeImage = images[activeIndex] ?? images[0];

	// Only active + its two neighbours are mounted => max 3 hi-res images in memory.
	const count = images.length;
	function isMounted(index: number) {
		const diff = Math.abs(index - activeIndex);
		return diff <= 1 || diff === count - 1;
	}

	function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
		if (e.key === "ArrowRight") {
			setActiveIndex((prev) => (prev + 1) % images.length);
		} else if (e.key === "ArrowLeft") {
			setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
		}
	}

	if (!activeImage) {
		return null;
	}

	return (
		<section
			aria-label="Image gallery"
			onKeyDown={handleKeyDown}
			className={`flex w-full flex-col gap-[clamp(0.5rem,1.5vw,0.875rem)] ${className}`}>
			{/* Hero Container: only ONE high-res image mounted at a time */}
			<figure className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
				{images.map((img, index) => {
					if (!isMounted(index)) return null;
					const isActive = index === activeIndex;
					return (
						// Stable key => the <img> is never remounted, only its visibility flips.
						// The previous/next images are mounted eagerly (hidden), so they are already
						// downloaded and decoded when selected => instant, flash-free switch.
						<div
							key={img}
							aria-hidden={!isActive}
							className={`absolute inset-0 ${isActive ? "opacity-100" : "pointer-events-none opacity-0"}`}>
							<AppImage
								src={img}
								alt={img}
								isAsset={true} // for dev preview untill real data comes
								sizePreset="content"
								priority={index === 0}
								loading="eager"
								className="object-cover"
							/>
						</div>
					);
				})}
			</figure>

			{/* Horizontally Scrollable Minimap (never wraps) */}
			<div
				role="tablist"
				aria-label="Select image"
				className="flex flex-nowrap gap-[clamp(0.5rem,1.2vw,0.75rem)] overflow-x-auto p-1 scroll-smooth snap-x snap-mandatory [scrollbar-width:thin]">
				{images.map((img, index) => {
					const isActive = index === activeIndex;
					return (
						<button
							key={img}
							type="button"
							role="tab"
							aria-selected={isActive}
							aria-label={`Show image ${index + 1} of ${images.length}: ${img}`}
							onClick={() => setActiveIndex(index)}
							className={`relative shrink-0 snap-start aspect-[16/10] w-[clamp(6.5rem,24vw,12rem)] overflow-hidden rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
								isActive
									? "ring-2 ring-light-primary dark:ring-dark-primary ring-offset-2 ring-offset-background opacity-100"
									: "border border-light-outline dark:border-dark-outline opacity-75 hover:opacity-100"
							}`}>
							<AppImage
								src={img}
								alt={img}
								isAsset={true}

								sizePreset="thumbnail"
								className="object-cover"
							/>
						</button>
					);
				})}
			</div>
		</section>
	);
}
