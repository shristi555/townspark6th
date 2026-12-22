import type { AppUser } from "@/lib/auth/user_class";
import { Compass, LayoutDashboard, MessageSquare, Settings, User } from "lucide-react";

export const userMenuIcons = {
	user: User,
	message: MessageSquare,
	settings: Settings,
	compass: Compass,
	dashboard: LayoutDashboard,
} as const;

export type UserMenuIconName = keyof typeof userMenuIcons;

export interface UserMenuItem {
	href: string;
	label: string;
	icon: UserMenuIconName;
}

export function getUserMenuItems(user: AppUser): UserMenuItem[] {
	const isGuide = user.isGuideUser();
	const items: UserMenuItem[] = [
		{ href: "/profile", label: "Profile", icon: "user" },
		{ href: "/bookings", label: "My Bookings", icon: "message" },
	];

	if (!isGuide) {
		items.push({ href: "/guide/apply", label: "Apply for Guide", icon: "compass" });
	}

	if (user.isAdmin()) {
		items.push({ href: "/admin/dashboard", label: "Admin Dashboard", icon: "dashboard" });
	}

	if (isGuide) {
		items.push(
			{ href: "/guide/bookings", label: "Guide Bookings", icon: "dashboard" },
			{ href: "/guide/tours", label: "My Tours", icon: "compass" },
		);
	}

	items.push({ href: "/settings", label: "Settings", icon: "settings" });

	return items;
}
