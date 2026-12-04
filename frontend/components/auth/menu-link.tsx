import Link from "next/link";
import type { ReactNode } from "react";

import { type UserMenuIconName, userMenuIcons } from "./user-menu-config";

interface MenuLinkProps {
	href: string;
	icon: UserMenuIconName;
	children: ReactNode;
}

export function MenuLink({ href, icon, children }: MenuLinkProps) {
	const Icon = userMenuIcons[icon];

	return (
		<li>
			<Link
				href={href}
				prefetch={false}
				className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground/85 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none">
				<Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
				<span>{children}</span>
			</Link>
		</li>
	);
}
