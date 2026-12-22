import { getServerSession } from "@/lib/auth/fetch";
import { Inter, Poppins } from "next/font/google";
import { cookies } from "next/headers";

import { RootProviders } from "@/components/providers/root-providers";

import "./globals.css";

const poppins = Poppins({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-poppins",
	display: "swap",
});

const inter = Inter({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-inter",
	display: "swap",
});

export interface RootLayoutProps {
	children: React.ReactNode;
}

export default async function RootLayout({ children }: RootLayoutProps) {
	const cookieStore = await cookies();
	const themeCookie = cookieStore.get("theme");
	const themeMode = themeCookie?.value || "system";

	const user = await getServerSession();

	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={`${poppins.variable} ${inter.variable} scroll-smooth`}>
			<body className="bg-background text-foreground font-primary antialiased selection:bg-primary/20 selection:text-primary min-h-screen">
				<RootProviders userSession={user} themeMode={themeMode}>
					{children}
				</RootProviders>
			</body>
		</html>
	);
}
