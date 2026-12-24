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
				<SheetTrigger>
					<Button
						variant="ghost"
						size="icon"
						aria-label="Open navigation menu"
						className="h-11 w-11 rounded-full transition-all hover:bg-white/10 active:scale-90">
						<Menu className="h-5 w-5" aria-hidden="true" />
					</Button>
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
							aria-label="Unseen Nepal — Home"
							className="group flex select-none items-center">
							<span className="font-display text-2xl font-black tracking-tight">
								<span className="text-foreground">Unseen</span>{" "}
								<span className="font-black text-emerald-500 dark:text-emerald-400">
									Nepal
								</span>
							</span>
						</Link>
						<SheetClose>
							<Button
								variant="ghost"
								size="icon"
								aria-label="Close navigation menu"
								className="h-10 w-10 rounded-full hover:bg-muted">
								<X className="h-5 w-5" aria-hidden="true" />
							</Button>
						</SheetClose>
					</SheetHeader>

					{children}
				</SheetContent>
			</Sheet>
		</div>
	);
}
