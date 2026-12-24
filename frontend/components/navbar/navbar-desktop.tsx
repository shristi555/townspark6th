import { ArrowUpRight, ChevronDown } from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import { type NavItem, iconMap } from "./nav-configs";
import { NavLink } from "./nav-link";

interface NavbarDesktopProps {
	navMenus: NavItem[];
	proFlatItems: NavItem[];
}

function DesktopDropdown({ menu }: { menu: NavItem }) {
	const Icon = iconMap[menu.icon];

	return (
		<li className="group/dropdown relative">
			<button
				type="button"
				aria-haspopup="menu"
				className={cn(
					"relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold tracking-tight transition-all duration-200",
					"text-foreground/60 dark:text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
					"group-hover/dropdown:bg-primary/10 group-hover/dropdown:text-primary dark:group-hover/dropdown:bg-primary/15",
					"group-has-[:focus-visible]/dropdown:bg-primary/10 group-has-[:focus-visible]/dropdown:text-primary",
					"group-has-[[aria-current=page]]/dropdown:bg-primary/10 group-has-[[aria-current=page]]/dropdown:text-primary group-has-[[aria-current=page]]/dropdown:shadow-sm dark:group-has-[[aria-current=page]]/dropdown:bg-primary/15",
				)}>
				<span className="flex items-center gap-1.5">
					<Icon
						size={14}
						aria-hidden="true"
						className="transition-transform group-hover/dropdown:scale-110 group-has-[[aria-current=page]]/dropdown:scale-110"
					/>
					{menu.title}
				</span>
				<ChevronDown
					size={12}
					aria-hidden="true"
					className="shrink-0 transition-transform duration-200 group-hover/dropdown:rotate-180 group-hover/dropdown:text-primary group-has-[:focus-visible]/dropdown:rotate-180 group-has-[:focus-visible]/dropdown:text-primary"
				/>
			</button>

			{menu.children && (
				<div
					className={cn(
						"pointer-events-none invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2.5 opacity-0 scale-95 transition-all duration-150 delay-100",
						"group-hover/dropdown:pointer-events-auto group-hover/dropdown:visible group-hover/dropdown:opacity-100 group-hover/dropdown:scale-100 group-hover/dropdown:delay-0",
						"group-has-[:focus-visible]/dropdown:pointer-events-auto group-has-[:focus-visible]/dropdown:visible group-has-[:focus-visible]/dropdown:opacity-100 group-has-[:focus-visible]/dropdown:scale-100 group-has-[:focus-visible]/dropdown:delay-0",
					)}>
					<ul
						aria-label={`${menu.title} submenu`}
						className="w-64 space-y-1 rounded-2xl border border-border/80 bg-background/95 p-2 shadow-2xl shadow-black/15 backdrop-blur-2xl dark:bg-card/95 dark:shadow-black/50">
						{menu.children.map((child) => {
							const ChildIcon = iconMap[child.icon];

							return (
								<li key={child.href}>
									<NavLink
										href={child.href}
										exact={child.exact}
										className={cn(
											"group/item flex items-center gap-3 rounded-xl p-2 text-left text-foreground/80 transition-all duration-200",
											"hover:bg-muted hover:text-foreground",
											"aria-[current=page]:bg-primary/10 aria-[current=page]:font-bold aria-[current=page]:text-primary",
										)}>
										<div
											className={cn(
												"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/40 bg-muted/70 text-primary transition-colors",
												"group-hover/item:border-primary group-hover/item:bg-primary group-hover/item:text-white",
												"group-aria-[current=page]/item:border-primary group-aria-[current=page]/item:bg-primary group-aria-[current=page]/item:text-white",
											)}>
											<ChildIcon size={14} aria-hidden="true" />
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between">
												<span className="truncate text-xs font-bold leading-tight">
													{child.title}
												</span>
												<ArrowUpRight
													aria-hidden="true"
													className="h-3 w-3 text-muted-foreground/40 transition-all group-hover/item:translate-x-0.5 group-hover/item:text-primary"
												/>
											</div>
										</div>
									</NavLink>
								</li>
							);
						})}
					</ul>
				</div>
			)}
		</li>
	);
}

function DesktopMenuList({ items, isPro = false }: { items: NavItem[]; isPro?: boolean }) {
	return (
		<>
			{items.map((menu) => {
				if (menu.children && menu.children.length > 0) {
					return <DesktopDropdown key={`${menu.title}-${menu.href}`} menu={menu} />;
				}

				const Icon = iconMap[menu.icon];

				return (
					<li key={`${menu.title}-${menu.href}`}>
						<NavLink
							href={menu.href}
							exact={menu.exact}
							className={cn(
								"group/link relative flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold tracking-tight transition-all duration-200",
								isPro
									? "text-foreground/60 hover:bg-primary/5 hover:text-primary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary dark:text-muted-foreground/80"
									: "text-foreground/50 hover:bg-foreground/5 hover:text-foreground aria-[current=page]:bg-foreground/10 aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:text-muted-foreground dark:aria-[current=page]:bg-white/10",
							)}>
							<Icon
								size={14}
								aria-hidden="true"
								className="transition-transform group-hover/link:scale-110 group-aria-[current=page]/link:scale-110"
							/>
							<span>{menu.title}</span>
						</NavLink>
					</li>
				);
			})}
		</>
	);
}

export function NavbarDesktop({ navMenus, proFlatItems }: NavbarDesktopProps) {
	return (
		<nav
			aria-label="Primary navigation"
			className="hidden nav:flex items-center rounded-full border border-foreground/5 bg-foreground/5 px-2 py-1.5 shadow-inner backdrop-blur-2xl">
			<ul className="flex items-center gap-1.5">
				<DesktopMenuList items={navMenus} isPro={false} />
				{proFlatItems.length > 0 && (
					<li role="presentation" aria-hidden="true" className="flex items-center">
						<Separator orientation="vertical" className="mx-2 h-5 bg-foreground/10" />
					</li>
				)}
				<DesktopMenuList items={proFlatItems} isPro={true} />
			</ul>
		</nav>
	);
}
