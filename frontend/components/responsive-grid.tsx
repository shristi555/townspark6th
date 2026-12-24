import { LayoutGrid, List } from "lucide-react";
import { type CSSProperties, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

interface ResponsiveGridProps {
	children: ReactNode;
	/** Minimum card width before wrapping in card/grid mode (CSS length, e.g. "18rem", "20rem") */
	minItemWidth?: string;
	/** Initial layout mode: "grid" (default) or "list" */
	defaultLayout?: "grid" | "list";
	/** Optional leading toolbar content rendered on the left of the layout switcher */
	toolbar?: ReactNode;
	/** Whether to show the Card / List toggle control (defaults to true) */
	showLayoutToggle?: boolean;
	className?: string;
}

const TOGGLE_LABEL_CLASS =
	"inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background";

export default function ResponsiveGrid({
	children,
	minItemWidth = "19rem",
	defaultLayout = "grid",
	toolbar,
	showLayoutToggle = true,
	className = "",
}: ResponsiveGridProps) {
	const rawId = useId();
	const scopeId = `rg-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

	return (
		<div data-layout-root="" className="flex w-full flex-col gap-5">
			{(toolbar || showLayoutToggle) && (
				<div
					data-layout-bar=""
					className="flex flex-wrap items-center justify-between gap-3">
					{toolbar ? <div className="min-w-0 flex-1">{toolbar}</div> : <div />}

					{showLayoutToggle && (
						<fieldset className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card p-1">
							<legend className="sr-only">Switch layout view</legend>

							<label htmlFor={`${scopeId}-grid`} className={TOGGLE_LABEL_CLASS}>
								<input
									id={`${scopeId}-grid`}
									type="radio"
									name={scopeId}
									value="grid"
									data-layout="grid"
									defaultChecked={defaultLayout === "grid"}
									className="sr-only"
								/>
								<LayoutGrid className="size-3.5" aria-hidden="true" />
								<span>Cards</span>
							</label>

							<label htmlFor={`${scopeId}-list`} className={TOGGLE_LABEL_CLASS}>
								<input
									id={`${scopeId}-list`}
									type="radio"
									name={scopeId}
									value="list"
									data-layout="list"
									defaultChecked={defaultLayout === "list"}
									className="sr-only"
								/>
								<List className="size-3.5" aria-hidden="true" />
								<span>List</span>
							</label>
						</fieldset>
					)}
				</div>
			)}

			<div
				style={
					{
						"--min-item-w": minItemWidth,
					} as CSSProperties
				}
				className={cn(
					"grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,var(--min-item-w)),1fr))] gap-4 sm:gap-5 layout-list:grid-cols-1 layout-list:gap-3",
					className,
				)}>
				{children}
			</div>
		</div>
	);
}
