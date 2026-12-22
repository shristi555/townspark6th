import type { AppUser } from "@/lib/auth/user_class";

import { EmailWarning } from "./email-warning";
import { LogoutButton } from "./logout-button";
import { MenuLink } from "./menu-link";
import UserAvatar from "./user-avatar";
import { getUserMenuItems } from "./user-menu-config";
import { UserMenuShell } from "./user-menu-shell";

interface UserDropdownProps {
	user: AppUser;
}

export function UserDropdown({ user }: UserDropdownProps) {
	const menuItems = getUserMenuItems(user);

	return (
		<div className="flex items-center gap-2">
			{!user.isEmailVerified && <EmailWarning />}

			<UserMenuShell
				triggerLabel={`Account menu for ${user.name}`}
				trigger={<UserAvatar user={user} />}>
				<div className="px-3 py-2.5">
					<p className="truncate text-sm font-bold">{user.name}</p>
				</div>

				<div role="separator" className="my-1 h-px bg-border" />

				<nav aria-label="Account navigation">
					<ul className="space-y-0.5">
						{menuItems.map((item) => (
							<MenuLink key={item.href} href={item.href} icon={item.icon}>
								{item.label}
							</MenuLink>
						))}
					</ul>
				</nav>

				<div role="separator" className="my-1 h-px bg-border" />

				<div className="mt-1">
					<LogoutButton />
				</div>
			</UserMenuShell>
		</div>
	);
}
