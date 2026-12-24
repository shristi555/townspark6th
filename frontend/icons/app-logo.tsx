import Link from "next/link";

interface AppLogoProps {
	enableLink?: boolean;
}

/**
 * The central logo for the app,
 *
 * ### Note
 * - currently we havent designed a svg or png logo for the app,
 * so we use this textual representation
 *
 * ### Rules
 * - never inline the AppLogo component in any other component (i.e, copy pasting just the internal layout code)
 * - always import and use this component itself
 *
 * Keeping it central will help us when replacing the logo in just one replacement
 *
 * ### Props
 *
 * - `enableLink`: if `false` the text just render as a text (not a link) or else the logo
 *   will be wrapped in a `<Link href="/">`
 *
 * @returns the app logo
 */
export function AppLogo({ enableLink = true }: AppLogoProps) {
	const Logo = (
		<span className="font-display text-xl font-black tracking-tight transition-transform duration-200 group-hover:scale-[1.02] sm:text-2xl">
			<span className="text-foreground">Town</span>{" "}
			<span className="font-black text-primary">Spark</span>
		</span>
	);

	if (enableLink) {
		return (
			<>
				<Link
					href="/"
					aria-label="Town Spark — Home"
					className="group flex shrink-0 select-none items-center py-1">
					{Logo}
				</Link>
			</>
		);
	}

	return (
		<div
			aria-label="Town Spark — Home"
			className="group flex shrink-0 select-none items-center py-1">
			{Logo}
		</div>
	);
}
export default AppLogo;
