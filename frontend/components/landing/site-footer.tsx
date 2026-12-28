import AppLogo from "@icons/app-logo";
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
	const currentYear = new Date().getFullYear();

	return (
		<footer className="mt-8 border-t border-border pt-10 pb-8">
			<div className="grid grid-cols-1 gap-10 md:grid-cols-12">
				<div className="flex flex-col gap-3 md:col-span-5">
					<AppLogo />
					<p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
						Transparent civic issue reporting and municipal progress tracking built for
						engaged neighborhoods across Nepal.
					</p>
				</div>

				<nav aria-label="Footer navigation" className="flex flex-col gap-3 md:col-span-3">
					<h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
						Explore
					</h3>
					<ul className="flex flex-col gap-2 text-sm text-muted-foreground">
						<li>
							<Link
								href="/issues"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								Community Issues
							</Link>
						</li>
						<li>
							<Link
								href="/about"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								About Us
							</Link>
						</li>
						<li>
							<Link
								href="/report-issue"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								Report an Issue
							</Link>
						</li>
						<li>
							<Link
								href="/login"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								Sign In
							</Link>
						</li>
					</ul>
				</nav>

				<div className="flex flex-col gap-3 md:col-span-4">
					<h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
						Contact
					</h3>
					<ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
						<li className="flex items-center gap-2.5">
							<Mail className="size-4 shrink-0 text-primary" aria-hidden="true" />
							<a
								href="mailto:support@townspark.org"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								support@townspark.org
							</a>
						</li>
						<li className="flex items-center gap-2.5">
							<Phone className="size-4 shrink-0 text-primary" aria-hidden="true" />
							<a
								href="tel:+977015550192"
								className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
								+977 01-555-0192
							</a>
						</li>
						<li className="flex items-start gap-2.5">
							<MapPin
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>Itahari &amp; Kathmandu Valley, Nepal</span>
						</li>
					</ul>
				</div>
			</div>

			<div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
				<p>&copy; {currentYear} Townspark. Built for transparent local communities.</p>
				<p>Open civic reporting for every ward.</p>
			</div>
		</footer>
	);
}
