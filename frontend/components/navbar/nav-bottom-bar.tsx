import { type NavItem, iconMap } from "./nav-configs";
import { NavLink } from "./nav-link";

export function MobileBottomBar({ items }: { items: NavItem[] }) {
	return (
		<nav
			aria-label="Quick navigation"
			className="nav:hidden fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-background/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl">
			<ul className="mx-auto grid max-w-md grid-cols-4">
				{items.slice(0, 4).map((item) => {
					const Icon = iconMap[item.icon];
					return (
						<li key={item.href}>
							<NavLink
								href={item.href}
								exact={item.exact}
								className="group flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold text-muted-foreground transition-colors aria-[current=page]:text-primary">
								<Icon
									size={18}
									aria-hidden="true"
									className="transition-transform group-aria-[current=page]:scale-110"
								/>
								<span className="truncate">{item.title}</span>
							</NavLink>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
