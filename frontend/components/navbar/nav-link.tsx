"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

export interface NavLinkProps extends ComponentProps<typeof Link> {
	/** Match exact pathname instead of prefix (always true for "/") */
	exact?: boolean;
}

export function NavLink({ href, exact = false, ...props }: NavLinkProps) {
	const pathname = usePathname();
	const target = typeof href === "string" ? href : (href.pathname ?? "");

	const isActive =
		exact || target === "/"
			? pathname === target
			: pathname === target || pathname.startsWith(`${target}/`);

	return (
		<Link
			href={href}
			aria-current={isActive ? "page" : undefined}
			data-active={isActive ? "true" : undefined}
			{...props}
		/>
	);
}
