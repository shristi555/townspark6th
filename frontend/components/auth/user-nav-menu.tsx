"use client";

import { User } from "lucide-react";
import Link from "next/link";

import UserAvatar from "@/components/image/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { LogoutButton } from "./logout-button";

interface UserNavMenuProps {
	user: {
		id: string;
		name: string;
		image?: string | null;
		email?: string | null;
	};
}

export function UserNavMenu({ user }: UserNavMenuProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label="Account menu"
				className="flex cursor-pointer items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				<UserAvatar user={user} width={34} height={34} />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<div className="px-2 py-1.5">
					<p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
					{user.email && (
						<p className="truncate text-xs text-muted-foreground">{user.email}</p>
					)}
				</div>
				<DropdownMenuSeparator />
				<DropdownMenuItem render={<Link href="/profile" />} className="cursor-pointer">
					<User className="size-4" aria-hidden="true" />
					<span>Profile</span>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<div className="p-0.5">
					<LogoutButton />
				</div>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
