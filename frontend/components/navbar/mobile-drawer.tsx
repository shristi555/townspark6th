"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { type MouseEvent, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";

interface MobileDrawerProps {
	children: ReactNode;
}

export function MobileDrawer({ children }: MobileDrawerProps) {
	const [open, setOpen] = useState(false);

	const handleContentClick = (e: MouseEvent<HTMLDivElement>) => {
		if ((e.target as HTMLElement).closest("a[href]")) {
			setOpen(false);
		}
	};

	return (
		<div className="nav:hidden">
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetTrigger
					render={
						<Button
							variant="ghost"
							size="icon"
							aria-label="Open navigation menu"
							className="h-11 w-11 rounded-full transition-all hover:bg-foreground/5 active:scale-90"
						/>
					}>
					<Menu className="h-5 w-5" aria-hidden="true" />
				</SheetTrigger>
				<SheetContent
					showCloseButton={false}
					side="left"
					onClick={handleContentClick}
					className="w-full max-w-sm overflow-y-auto border-r-border/40 bg-background/95 px-6 py-8 shadow-2xl backdrop-blur-3xl">
					<SheetHeader className="mb-8 flex flex-row items-center justify-between space-y-0">
						<SheetTitle className="sr-only">Site Navigation</SheetTitle>
						<Link
							href="/"
							aria-label="Town Spark — Home"
							className="group flex select-none items-center">
							<span className="font-display text-2xl font-black tracking-tight">
								<span className="text-foreground">Town</span>{" "}
								<span className="font-black text-primary">Spark</span>
							</span>
						</Link>
						<SheetClose
							render={
								<Button
									variant="ghost"
									size="icon"
									aria-label="Close navigation menu"
									className="h-10 w-10 rounded-full hover:bg-muted"
								/>
							}>
							<X className="h-5 w-5" aria-hidden="true" />
						</SheetClose>
					</SheetHeader>

					{children}
				</SheetContent>
			</Sheet>
		</div>
	);
}
