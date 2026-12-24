// components/gallery/image-gallery.tsx
import { Camera, Images } from "lucide-react";
import { useId } from "react";

import { AppImage } from "@/components/image/app-image";
import { cn } from "@/lib/utils";

import { ImageDialog } from "./image-dialog";

export interface ImageGalleryProps {
	featuredImage: string;
	additionalImages?: readonly string[];
	className?: string;
}

export function ImageGallery({
	featuredImage,
	additionalImages = [],
	className,
}: ImageGalleryProps) {
	const rawId = useId();
	const scopeId = `gal-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

	const allImages = [featuredImage, ...additionalImages];
	const visibleAdditional = additionalImages.slice(0, 2);
	const remainingCount = additionalImages.length - 2;

	return (
		<div id={scopeId} className={cn("w-full", className)}>
			{/* Bento Grid Preview */}
			<div className="group/gallery flex w-full select-none flex-col gap-3.5 sm:gap-4 md:grid md:grid-cols-4">
				{/* Featured Image -> opens lightbox at index 0 */}
				<label
					htmlFor={`${scopeId}-r-0`}
					aria-label="Open full image gallery starting from featured photo"
					className={cn(
						"relative block h-[280px] w-full cursor-pointer overflow-hidden rounded-2xl border border-border/50 text-left shadow-sm transition-all duration-300 hover:shadow-lg sm:h-[380px] sm:rounded-3xl md:h-[480px]",
						allImages.length > 1 ? "md:col-span-3" : "md:col-span-4",
					)}>
					<AppImage
						src={featuredImage}
						alt="Featured view"
						fill
						priority
						sizes="(max-width: 768px) 100vw, (max-width: 1200px) 75vw, 65vw"
						className="bg-muted object-cover transition-transform duration-700 group-hover/gallery:scale-[1.02]"
					/>
					<div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 transition-opacity group-hover/gallery:opacity-40" />

					<div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md sm:bottom-5 sm:left-5">
						<Camera className="size-3.5 text-primary" aria-hidden="true" />
						<span>Destination Highlights</span>
					</div>

					{allImages.length > 1 && (
						<div className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md sm:right-5 sm:bottom-5 md:hidden">
							<Images className="size-3.5 text-primary" aria-hidden="true" />
							<span>{allImages.length} photos</span>
						</div>
					)}
				</label>

				{/* Side Thumbnails -> open lightbox directly at index 1 or 2 */}
				{allImages.length > 1 && (
					<div className="grid h-[120px] grid-cols-2 gap-3.5 sm:h-[150px] sm:gap-4 md:h-[480px] md:grid-cols-1 md:grid-rows-2">
						{visibleAdditional.map((img, idx) => {
							const imageIndex = idx + 1;
							const showMoreOverlay = idx === 1 && remainingCount > 0;

							return (
								<label
									key={`${img}-${imageIndex}`}
									htmlFor={`${scopeId}-r-${imageIndex}`}
									aria-label={
										showMoreOverlay
											? `Open gallery to view ${remainingCount} more photos`
											: `Open gallery photo ${imageIndex + 1}`
									}
									className="group/thumb relative block h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-border/50 bg-muted shadow-sm transition-all duration-300 hover:shadow-lg">
									<AppImage
										src={img}
										alt={`Additional view ${imageIndex}`}
										fill
										priority={idx === 0}
										sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
										className="object-cover transition-transform duration-700 group-hover/thumb:scale-105"
									/>
									{showMoreOverlay && (
										<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 font-semibold text-white backdrop-blur-[2px] transition-colors hover:bg-black/65">
											<span className="text-xl font-bold sm:text-2xl">
												+{remainingCount}
											</span>
											<span className="text-[11px] font-medium tracking-wide uppercase text-white/80">
												More Photos
											</span>
										</div>
									)}
								</label>
							);
						})}
					</div>
				)}
			</div>

			{/* Shared-State 0-JS Lightbox */}
			<ImageDialog scopeId={scopeId} images={allImages} />
		</div>
	);
}

export default ImageGallery;
