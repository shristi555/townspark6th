import { AppImage } from "../image/app-image";
import { IssueGalleryInteractive } from "./issue-gallery-interactive";

// export interface GalleryImage {
// 	id: string;
// 	src: string;
// 	alt: string;
// 	isAsset?: boolean;
// }

interface IssueGalleryProps {
	images: string[]; // the storage keys of images since they will definately come from backend
	className?: string;
	priority?: boolean;
}

export function IssueGallery({ images, priority = false, className = "" }: IssueGalleryProps) {
	if (!images || images.length === 0) return null;

	// Single image: 100% Server Component, 0 KB client JS
	if (images.length === 1) {
		const first = images[0]!;
		return (
			<figure
				className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container ${className}`}>
				<AppImage
					src={first}
					alt={first}

					sizePreset="content"
					priority={priority}
					className="object-cover"
				/>
			</figure>
		);
	}

	return <IssueGalleryInteractive images={images} className={className} />;
}
