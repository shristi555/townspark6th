import { getServerSession } from "@auth/server_side_service";
import { AuthProvider } from "@providers/auth-provider";
import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";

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
	title: "Townspark — Civic Issue Reporting & Locality Tracking",
	description:
		"Civic issue reporting, 500m duplicate verification, and municipal progress tracking platform for Lalitpur Metropolitan City and Kathmandu Valley.",
	openGraph: {
		title: "Townspark — Civic Issue Reporting & Locality Tracking",
		description:
			"Report neighborhood issues, prevent duplicates with 500m nearby checks, and track transparent resolution timelines.",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: "Townspark — Civic Issue Reporting & Locality Tracking",
		description:
			"Report neighborhood issues, prevent duplicates with 500m nearby checks, and track transparent resolution timelines.",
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
				className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased transition-colors duration-150 ease-out"
				suppressHydrationWarning>
				<AuthProvider initialUser={user}>
					{children}
					<Toaster richColors position="top-right" />
				</AuthProvider>
			</body>
		</html>
	);
}
