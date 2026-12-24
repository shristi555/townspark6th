import { getServerSession } from "@auth/server_side_service";
import { RootProviders } from "@providers/root-provider";
import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-plus-jakarta-sans",
	display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
	subsets: ["latin"],
	weight: ["500", "600"],
	variable: "--font-jetbrains-mono",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Townspark — Civic Issue Reporting & Tracking",
	description: "Civic issue reporting, and municipal progress tracking platform for Nepal.",
	openGraph: {
		title: "Townspark — Civic Issue Reporting & Locality Tracking",
		description: "Report neighborhood issues, and track transparent resolution timelines.",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: "Townspark — Civic Issue Reporting & Locality Tracking",
		description: "Report neighborhood issues, and track transparent resolution timelines.",
	},
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
	const user = await getServerSession();

	return (
		<html
			lang="en"
			className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
			suppressHydrationWarning>
			<body
				className="bg-background text-foreground font-sans antialiased transition-colors duration-150 ease-out"
				suppressHydrationWarning>
				<RootProviders userSession={user} themeMode="dark">
					{children}
				</RootProviders>
			</body>
		</html>
	);
}
