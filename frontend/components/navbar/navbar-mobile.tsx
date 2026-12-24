import { ChevronRight } from "lucide-react";

import { MobileDrawer } from "./mobile-drawer";
import { type NavItem, iconMap } from "./nav-configs";
import { NavLink } from "./nav-link";

interface NavbarMobileProps {
	navMenus: NavItem[];
	professionalLinks: NavItem[];
}

export function NavbarMobile({ navMenus, professionalLinks }: NavbarMobileProps) {
	return (
		<MobileDrawer>
			<nav aria-label="Mobile navigation" className="space-y-8 pb-10">
				<section aria-labelledby="mobile-nav-explore" className="space-y-4">
					<h2
						id="mobile-nav-explore"
						className="ml-2 text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/60">
						Explore Discovery
					</h2>
					<ul className="space-y-3">
						{navMenus.map((menu) => {
							const isStandalone = !menu.children || menu.children.length === 0;
							const Icon = iconMap[menu.icon];

							return (
								<li
									key={menu.title}
									className="overflow-hidden rounded-xl border border-border/40 bg-card/40 p-1 shadow-sm backdrop-blur-md">
									{isStandalone ? (
										<NavLink
											href={menu.href}
											exact={menu.exact}
											className="group flex items-center justify-between rounded-lg px-4 py-4 text-sm font-bold transition-all hover:bg-primary/5 aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary">
											<div className="flex items-center gap-4">
												<div className="rounded-lg border border-border/40 bg-background/50 p-2 transition-colors group-hover:bg-primary/10">
													<Icon
														className="h-4 w-4 text-primary"
														aria-hidden="true"
													/>
												</div>
												<span>{menu.title}</span>
											</div>
											<ChevronRight
												aria-hidden="true"
												className="h-4 w-4 text-muted-foreground/30 transition-transform group-hover:translate-x-1"
											/>
										</NavLink>
									) : (
										<div className="space-y-1">
											<div className="flex items-center gap-3 border-b border-border/40 bg-muted/20 px-4 py-3">
												<Icon
													className="h-4 w-4 text-primary/60"
													aria-hidden="true"
												/>
												<span className="text-xs font-black uppercase tracking-widest text-muted-foreground/80">
													{menu.title}
												</span>
											</div>
											<ul className="space-y-1 p-1">
												{menu.children?.map((child) => {
													const ChildIcon = iconMap[child.icon];

													return (
														<li key={child.href}>
															<NavLink
																href={child.href}
																exact={child.exact}
																className="group flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition-all hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-bold aria-[current=page]:text-foreground">
																<div className="flex items-center gap-3">
																	<div className="rounded-lg border border-border/40 bg-background/50 p-1.5 transition-colors group-hover:bg-primary/10">
																		<ChildIcon
																			className="h-3.5 w-3.5 text-primary"
																			aria-hidden="true"
																		/>
																	</div>
																	<span>{child.title}</span>
																</div>
																<ChevronRight
																	aria-hidden="true"
																	className="h-4 w-4 text-muted-foreground/30 transition-transform group-hover:translate-x-1"
																/>
															</NavLink>
														</li>
													);
												})}
											</ul>
										</div>
									)}
								</li>
							);
						})}
					</ul>
				</section>

				{professionalLinks.length > 0 && (
					<section aria-labelledby="mobile-nav-pro" className="space-y-4">
						<h2
							id="mobile-nav-pro"
							className="ml-2 text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/60">
							Professional Hub
						</h2>
						<ul className="space-y-3">
							{professionalLinks.map((menu) => (
								<li
									key={menu.title}
									className="rounded-xl border border-border/40 bg-card/40 p-4 shadow-sm backdrop-blur-md">
									<div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary/80">
										<span
											className="h-1.5 w-1.5 rounded-full bg-primary"
											aria-hidden="true"
										/>
										{menu.title}
									</div>
									<ul className="space-y-1">
										{menu.children?.map((child) => {
											const ChildIcon = iconMap[child.icon];

											return (
												<li key={child.href}>
													<NavLink
														href={child.href}
														exact={child.exact}
														className="group flex items-center gap-4 rounded-lg px-4 py-3 text-sm font-medium transition-all hover:bg-primary/5 hover:text-primary aria-[current=page]:bg-primary/10 aria-[current=page]:font-bold aria-[current=page]:text-primary">
														<ChildIcon
															className="h-4 w-4 transition-transform group-hover:scale-110"
															aria-hidden="true"
														/>
														<span>{child.title}</span>
													</NavLink>
												</li>
											);
										})}
									</ul>
								</li>
							))}
						</ul>
					</section>
				)}
			</nav>
		</MobileDrawer>
	);
}
