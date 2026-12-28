import type { Metadata } from "next";

import { AboutHero } from "@/components/about/about-hero";
import { AboutMotivation } from "@/components/about/about-motivation";
import { AboutProblems } from "@/components/about/about-problems";
import { AboutSolutions } from "@/components/about/about-solutions";
import { SiteFooter } from "@/components/landing/site-footer";

export const metadata: Metadata = {
	title: "About Us — Townspark",
	description:
		"Learn why Townspark was built, the civic reporting problems it tackles, and how its features keep local repairs transparent.",
};

export default function AboutPage() {
	return (
		<div className="flex flex-col gap-14 sm:gap-16">
			<AboutHero />
			<AboutMotivation />
			<AboutProblems />
			<AboutSolutions />
			<SiteFooter />
		</div>
	);
}
