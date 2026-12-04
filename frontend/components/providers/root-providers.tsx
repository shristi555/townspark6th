"use client";

import { AuthProvider } from "@providers/auth_provider";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import React from "react";
import { Toaster } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";

interface RootProvidersProps {
	children: React.ReactNode;
	userSession: AuthSession | null;
	themeMode: string;
}

export function RootProviders({ children, userSession: user, themeMode }: RootProvidersProps) {
	return (
		<NextThemesProvider
			attribute="class"
			defaultTheme={themeMode}
			enableSystem={false}
			disableTransitionOnChange>
			<AuthProvider initialUser={user}>
				<TooltipProvider delayDuration={1000}>
					{children}
					<Toaster
						position="bottom-right"
						richColors
						closeButton
						expand={false}
						duration={4000}
					/>
				</TooltipProvider>
			</AuthProvider>
		</NextThemesProvider>
	);
}
