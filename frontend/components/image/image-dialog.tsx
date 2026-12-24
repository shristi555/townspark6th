// components/gallery/image-dialog.tsx
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { AppImage } from "@/components/image/app-image";

export interface ImageDialogProps {
	scopeId: string;
	images: readonly string[];
}

export function ImageDialog({ scopeId, images }: ImageDialogProps) {
	const count = images.length;
	if (count === 0) return null;

	const rules: string[] = [
		`#${scopeId} [data-lightbox]{display:none;content-visibility:hidden}`,
		`#${scopeId}:has(#${scopeId}-r-closed:not(:checked)) [data-lightbox]{display:flex;content-visibility:visible}`,
		`body:has(#${scopeId}-r-closed:not(:checked)){overflow:hidden}`,
		`#${scopeId} [data-slide]{content-visibility:hidden;opacity:0;pointer-events:none}`,
		`#${scopeId} [data-nav],#${scopeId} [data-counter]{display:none}`,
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
			`#${scopeId}:has(#${scopeId}-r-${i}:checked) [data-counter="${i}"]{display:inline-flex}`,
			`#${scopeId}:has(#${scopeId}-r-${i}:checked) [data-thumb="${i}"]{border-color:var(--primary);opacity:1;transform:scale(1.05)}`,
		);
	}

	return (
		<>
			<style>{rules.join("\n")}</style>

			{/* Viewport-pinned radio group: focusing never jumps page scroll */}
			<div className="fixed top-0 left-0 size-0 overflow-hidden" aria-hidden="true">
				<input
					id={`${scopeId}-r-closed`}
					type="radio"
					name={scopeId}
					defaultChecked
					className="sr-only"
				/>
				{images.map((_, index) => (
					<input
						key={index}
						id={`${scopeId}-r-${index}`}
						type="radio"
						name={scopeId}
						className="sr-only"
					/>
				))}
			</div>

			{/* Lightbox Overlay */}
			<div
				data-lightbox=""
				role="dialog"
				aria-modal="true"
				aria-label="Image gallery lightbox"
				className="fixed inset-0 z-[2000] items-center justify-center bg-black/95 backdrop-blur-md">
				{/* Backdrop click-to-close */}
				<label
					htmlFor={`${scopeId}-r-closed`}
					aria-label="Close image gallery"
					className="absolute inset-0 cursor-default"
				/>

				{/* Close Button */}
				<label
					htmlFor={`${scopeId}-r-closed`}
					aria-label="Close image gallery"
					className="absolute top-4 right-4 z-[2100] flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-all duration-200 hover:bg-white/20 active:scale-95 md:top-6 md:right-6 md:size-11">
					<X className="size-5" aria-hidden="true" />
				</label>

				{/* Modal Shell */}
				<div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden bg-black shadow-2xl md:h-[88vh] md:w-[94vw] md:flex-row md:rounded-2xl md:border md:border-white/10 md:bg-[#090d16] lg:w-[92vw]">
					{/* Mobile Top Bar: Active Counter */}
					<div className="z-10 flex items-center justify-between border-b border-white/10 bg-black/40 px-4 py-3 md:hidden">
						{images.map((_, index) => (
							<span
								key={`m-cnt-${index}`}
								data-counter={index}
								className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white/90">
								{index + 1} / {count}
							</span>
						))}
					</div>

					{/* Main Lightbox Stage */}
					<div className="relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden bg-black">
						{images.map((img, index) => (
							<div
								key={`lb-${img}-${index}`}
								data-slide={index}
								className="absolute inset-0 flex items-center justify-center p-2 transition-opacity duration-200 sm:p-4 md:p-6">
								<div className="relative h-full w-full">
									<AppImage
										src={img}
										alt={`Gallery image ${index + 1} of ${count}`}
										fill
										sizes="(max-width: 768px) 100vw, (max-width: 1200px) 85vw, 75vw"
										className="object-contain"
									/>
								</div>
							</div>
						))}

						{/* Prev / Next Controls */}
						{count > 1 &&
							images.map((_, index) => {
								const prev = (index - 1 + count) % count;
								const next = (index + 1) % count;
								return (
									<div
										key={`lb-nav-${index}`}
										data-nav={index}
										className="pointer-events-none absolute inset-x-3 top-1/2 z-20 -translate-y-1/2 items-center justify-between md:inset-x-5">
										<label
											htmlFor={`${scopeId}-r-${prev}`}
											aria-label="Previous image"
											className="pointer-events-auto flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/60 text-white transition-colors hover:bg-primary active:scale-95 md:size-12">
											<ChevronLeft className="size-6" aria-hidden="true" />
										</label>
										<label
											htmlFor={`${scopeId}-r-${next}`}
											aria-label="Next image"
											className="pointer-events-auto flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/60 text-white transition-colors hover:bg-primary active:scale-95 md:size-12">
											<ChevronRight className="size-6" aria-hidden="true" />
										</label>
									</div>
								);
							})}
					</div>

					{/* Mobile Bottom Thumbnail Strip */}
					{count > 1 && (
						<div className="z-20 flex shrink-0 flex-col border-t border-white/10 bg-slate-950/95 md:hidden">
							<div className="no-scrollbar flex flex-row gap-2 overflow-x-auto scroll-smooth p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
								{images.map((img, index) => (
									<label
										key={`m-thumb-${img}-${index}`}
										htmlFor={`${scopeId}-r-${index}`}
										data-thumb={index}
										aria-label={`Jump to image ${index + 1}`}
										className="relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 border-white/10 opacity-50 transition-all duration-200 hover:opacity-90">
										<AppImage
											src={img}
											alt={`Thumbnail ${index + 1}`}
											fill
											sizes="56px"
											className="object-cover"
										/>
									</label>
								))}
							</div>
						</div>
					)}

					{/* Desktop Right Sidebar */}
					{count > 1 && (
						<aside className="hidden shrink-0 flex-col border-l border-white/10 bg-slate-900 md:flex md:w-[300px] lg:w-[380px]">
							<div className="flex items-center justify-between border-b border-white/10 p-4 text-white lg:p-5">
								<h4 className="text-sm font-semibold lg:text-base">Gallery</h4>
								{images.map((_, index) => (
									<span
										key={`d-cnt-${index}`}
										data-counter={index}
										className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-400">
										{index + 1} / {count}
									</span>
								))}
							</div>

							<div className="grid flex-1 auto-rows-max grid-cols-3 gap-3 overflow-y-auto p-4">
								{images.map((img, index) => (
									<label
										key={`d-thumb-${img}-${index}`}
										htmlFor={`${scopeId}-r-${index}`}
										data-thumb={index}
										aria-label={`View image ${index + 1}`}
										className="relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-white/5 opacity-70 transition-all duration-200 hover:border-white/30 hover:opacity-100">
										<AppImage
											src={img}
											alt={`Thumbnail ${index + 1}`}
											fill
											sizes="100px"
											className="object-cover"
										/>
									</label>
								))}
							</div>
						</aside>
					)}
				</div>
			</div>
		</>
	);
}
