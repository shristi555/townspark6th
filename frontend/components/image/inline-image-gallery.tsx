// components/gallery/inline-gallery.tsx
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import { AppImage } from "@/components/image/app-image";
import { cn } from "@/lib/utils";

export interface InlineGalleryProps {
	images: readonly string[];
	className?: string;
}

export function InlineGallery({ images, className }: InlineGalleryProps) {
	const rawId = useId();
	const scopeId = `ig-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const count = images.length;

	if (count === 0) return null;

	const rules: string[] = [
		`#${scopeId} [data-slide]{content-visibility:hidden;opacity:0;pointer-events:none}`,
		`#${scopeId} [data-nav]{display:none}`,
	];

	for (let i = 0; i < count; i++) {
		if (count > 1) {
			const prev = (i - 1 + count) % count;
			const next = (i + 1) % count;
			rules.push(
				`#${scopeId}:has(#${scopeId}-r-${i}:checked) :is([data-slide="${prev}"],[data-slide="${next}"]){content-visibility:visible;opacity:0;pointer-events:none;z-index:1}`,
				`#${scopeId}:has(#${scopeId}-r-${i}:checked) [data-nav="${i}"]{display:flex}`,
			);
		}
		rules.push(
			`#${scopeId}:has(#${scopeId}-r-${i}:checked) [data-slide="${i}"]{content-visibility:visible;opacity:1;pointer-events:auto;z-index:2}`,
		);
	}

	return (
		<section
			id={scopeId}
			aria-label="Image gallery"
			className={cn("flex w-full flex-col gap-[clamp(0.5rem,1.5vw,0.875rem)]", className)}>
			<style>{rules.join("\n")}</style>

			{/* Hero Stage: 1x DOM, max 3 decoded slides (active + prev/next) */}
			<figure className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-card">
				{images.map((img, index) => (
					<div
						key={`${img}-${index}`}
						data-slide={index}
						className="absolute inset-0 transition-opacity duration-200">
						<AppImage
							src={img}
							alt={`Gallery image ${index + 1} of ${count}`}
							sizePreset="content"
							priority={index === 0}
							loading="eager"
							className="object-cover"
						/>
					</div>
				))}

				{/* Pure-CSS Prev / Next Overlays */}
				{count > 1 &&
					images.map((_, index) => {
						const prev = (index - 1 + count) % count;
						const next = (index + 1) % count;
						return (
							<div
								key={`nav-${index}`}
								data-nav={index}
								className="pointer-events-none absolute inset-x-3 top-1/2 z-10 -translate-y-1/2 items-center justify-between">
								<label
									htmlFor={`${scopeId}-r-${prev}`}
									aria-label="Previous image"
									className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-primary">
									<ChevronLeft className="size-5" aria-hidden="true" />
								</label>
								<label
									htmlFor={`${scopeId}-r-${next}`}
									aria-label="Next image"
									className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-primary">
									<ChevronRight className="size-5" aria-hidden="true" />
								</label>
							</div>
						);
					})}
			</figure>

			{/* Horizontally Scrollable Minimap */}
			{count > 1 && (
				<fieldset className="min-w-0 border-0 p-0">
					<legend className="sr-only">Select gallery image</legend>
					<div className="no-scrollbar flex flex-nowrap gap-[clamp(0.5rem,1.2vw,0.75rem)] overflow-x-auto p-1 scroll-smooth snap-x snap-mandatory">
						{images.map((img, index) => (
							<label
								key={`thumb-${img}-${index}`}
								htmlFor={`${scopeId}-r-${index}`}
								className="relative aspect-[16/10] w-[clamp(6.5rem,24vw,12rem)] shrink-0 cursor-pointer snap-start overflow-hidden rounded-lg border border-border opacity-75 transition-all hover:opacity-100 has-checked:border-transparent has-checked:opacity-100 has-checked:ring-2 has-checked:ring-primary has-checked:ring-offset-2 has-checked:ring-offset-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
								<input
									id={`${scopeId}-r-${index}`}
									type="radio"
									name={scopeId}
									defaultChecked={index === 0}
									className="sr-only"
								/>
								<AppImage
									src={img}
									alt={`Show image ${index + 1} of ${count}`}
									sizePreset="thumbnail"
									className="object-cover"
								/>
							</label>
						))}
					</div>
				</fieldset>
			)}
		</section>
	);
}
