import { AppImage } from "@/components/image/app-image";

const ABOUT_HERO_IMAGE_URL =
	"https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=80";

export function AboutHero() {
	return (
		<section
			aria-labelledby="about-hero-heading"
			className="grid grid-cols-1 items-center gap-8 pt-4 lg:grid-cols-12 lg:gap-12">
			<div className="flex flex-col gap-5 lg:col-span-6">
				<h1
					id="about-hero-heading"
					className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
					Making local infrastructure care open, accountable, and shared.
				</h1>
				<p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
					Townspark is a civic reporting platform built to close the gap between residents
					who notice everyday street problems and the municipal teams responsible for
					fixing them.
				</p>
			</div>

			<div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card) lg:col-span-6">
				<AppImage
					src={ABOUT_HERO_IMAGE_URL}
					alt="Community members gathered around a table planning neighborhood improvements"
					priority
					sizePreset="hero"
					className="object-cover"
				/>
			</div>
		</section>
	);
}
