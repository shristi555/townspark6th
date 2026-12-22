import type { ReactNode } from "react";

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
			className={`grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,var(--min-item-w)),1fr))] gap-[clamp(0.5rem,2.5vw,0.25rem)]  ${className} `}>
			{children}
		</div>
	);
}
