export default function ChevronIcon({ direction }: { direction: "left" | "right" }) {
	return (
		<svg
			className="size-4 shrink-0 text-foreground"
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
			aria-hidden="true">
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={2}
				d={direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
			/>
		</svg>
	);
}
