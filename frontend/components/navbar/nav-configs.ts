import {
	BookOpen,
	CalendarCheck,
	Compass,
	Footprints,
	HelpCircle,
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
		title: "Explore",
		href: "/explore",
		icon: "Compass",
	},
	{
		title: "Report Issue",
		href: "/report-issue",
		icon: "TrendingUp",
	},
	{
		title: "About Us",
		href: "/about",
		icon: "Info",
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
