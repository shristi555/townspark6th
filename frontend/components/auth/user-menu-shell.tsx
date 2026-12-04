"use client";

import { type MouseEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

interface UserMenuShellProps {
	trigger: ReactNode;
	triggerLabel: string;
	children: ReactNode;
}

export function UserMenuShell({ trigger, triggerLabel, children }: UserMenuShellProps) {
	const [open, setOpen] = useState(false);
	const menuId = useId();
	const containerRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!open) return;

		const handlePointerDown = (e: PointerEvent) => {
			if (e.target instanceof Node && !containerRef.current?.contains(e.target)) {
				setOpen(false);
			}
		};

		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				setOpen(false);
				triggerRef.current?.focus();
			}
		};

		document.addEventListener("pointerdown", handlePointerDown);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [open]);

	const handlePanelClick = (e: MouseEvent<HTMLDivElement>) => {
		if (e.target instanceof Element && e.target.closest("a[href]")) {
			setOpen(false);
		}
	};

	return (
		<div ref={containerRef} className="relative">
			<button
				ref={triggerRef}
				type="button"
				aria-label={triggerLabel}
				aria-haspopup="true"
				aria-expanded={open}
				aria-controls={menuId}
				onClick={() => setOpen((prev) => !prev)}
				className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full p-0 transition-transform hover:bg-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				{trigger}
			</button>

			<div
				id={menuId}
				hidden={!open}
				onClick={handlePanelClick}
				className="absolute right-0 top-full z-50 mt-2 w-56 origin-top-right rounded-2xl border border-border/80 bg-popover/95 p-2 text-popover-foreground shadow-xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
				{children}
			</div>
		</div>
	);
}
