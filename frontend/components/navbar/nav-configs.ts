import {
	BookOpen,
	CalendarCheck,
	Compass,
	Footprints,
	HelpCircle,
	Home,
	Image as ImageIcon,
	Info,
	LayoutDashboard,
	Map,
	MapPin,
	MessageCircle,
	Navigation2,
	Settings,
	TrendingUp,
	Users,
} from "lucide-react";
import "server-only";

export const iconMap = {
	Map,
	BookOpen,
	ImageIcon,
	Footprints,
	HelpCircle,
	Home,
	Settings,
	LayoutDashboard,
	CalendarCheck,
	Navigation2,
	TrendingUp,
	Compass,
	MessageCircle,
	MapPin,
	Users,
	Info,
} as const;

export type NavIconName = keyof typeof iconMap;

export type NavItem = {
	title: string;
	href: string;
	icon: NavIconName;
	children?: NavItem[];
	role?: PossibleAuthRole;
	needsLogin?: boolean;
	exact?: boolean;
};

export const navMenus: NavItem[] = [
	{
		title: "Home",
		href: "/",
		icon: "Home",
		exact: true,
	},
	{
		title: "Report Issue",
		href: "/report-issue",
		icon: "TrendingUp",
	},
];

export const adminMenu: NavItem = {
	title: "Admin",
	href: "/admin",
	icon: "Settings",
	children: [
		{
			title: "Admin",
			href: "/admin",
			icon: "LayoutDashboard",
		},
	],
};
