"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import React from "react";
import { Toaster } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";

interface RootProvidersProps {
	children: React.ReactNode;

	themeMode: string;
}

export function RootProviders({ children, themeMode }: RootProvidersProps) {
	return (
		<NextThemesProvider
			attribute="class"
			defaultTheme={themeMode}
			enableSystem={false}
			disableTransitionOnChange>

			<TooltipProvider delay={1000}>
				{children}
				<Toaster
					position="bottom-right"
					richColors
					closeButton
					expand={false}
					duration={4000}
				/>
			</TooltipProvider>
		</NextThemesProvider>
	);
}
