import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ResponsiveGridProps {
	children: ReactNode;
	/** Minimum card width before wrapping (CSS length, e.g. "18rem", "20rem") */
	minItemWidth?: string;
	className?: string;
}

export default function ResponsiveGrid({
	children,
	minItemWidth = "20rem",
	className = "",
}: ResponsiveGridProps) {
	return (
		<div
			style={
				{
					"--min-item-w": minItemWidth,
				} as React.CSSProperties
			}
			className={cn(
				"grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,var(--min-item-w)),1fr))] gap-4 sm:gap-5",
				className,
			)}>
			{children}
		</div>
	);
}
