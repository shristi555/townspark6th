import { ImageOff } from "lucide-react";

import ImageGallery from "@/components/image/image-gallery";

export interface UpdateApprovalProofGalleryProps {
	proofImages?: string[] | null;
}

export function UpdateApprovalProofGallery({ proofImages }: UpdateApprovalProofGalleryProps) {
	const validImages = (proofImages ?? []).map((img) => img.trim()).filter(Boolean);

	return (
		<section
			aria-labelledby="proof-gallery-heading"
			className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
			<div className="flex items-center justify-between gap-2">
				<h2
					id="proof-gallery-heading"
					className="text-base font-semibold tracking-tight text-foreground">
					Proof Photos
				</h2>
				<span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-secondary-foreground">
					{validImages.length}
				</span>
			</div>

			{validImages.length > 0 ? (
				<ImageGallery
					featuredImage={validImages[0]!}
					additionalImages={validImages.slice(1)}
				/>
			) : (
				<div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/60 px-4 py-10 text-center text-metadata">
					<ImageOff className="size-7" aria-hidden="true" />
					<p className="text-sm font-medium">No proof photos attached</p>
				</div>
			)}
		</section>
	);
}
