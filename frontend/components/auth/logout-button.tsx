"use client";

import { useAuth } from "@providers/auth_provider";
import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

export function LogoutButton() {
	const { logout } = useAuth();
	const router = useRouter();
	const [isLoggingOut, setIsLoggingOut] = useState(false);
	const [isPending, startTransition] = useTransition();

	const loading = isLoggingOut || isPending;

	const handleLogout = async () => {
		if (loading) return;
		setIsLoggingOut(true);

		try {
			await logout();
			startTransition(() => {
				router.replace("/login");
				router.refresh();
			});
		} finally {
			setIsLoggingOut(false);
		}
	};

	return (
		<Button
			type="button"
			variant="ghost"
			onClick={() => void handleLogout()}
			disabled={loading}
			aria-busy={loading}
			className="w-full cursor-pointer justify-start rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive">
			{loading ? (
				<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
			) : (
				<LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
			)}
			<span>{loading ? "Logging out..." : "Logout"}</span>
		</Button>
	);
}
