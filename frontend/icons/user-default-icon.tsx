import type { SVGProps } from "react";

export function UserDefaultIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1em"
			height="1em"
			viewBox="0 0 24 24"
			{...props}>
			{/* Icon from IconOven by Appic Marketing - MIT */}
			<g
				fill="none"
				stroke="#888888"
				strokeLinecap="square"
				strokeMiterlimit="2"
				strokeWidth="1.5">
				<circle cx="12" cy="7.25" r="4" />
				<path d="M5 20.25h15v-1c0-3-3.6-5.25-8-5.25s-8 2.25-8 5.25v1z" />
			</g>
		</svg>
	);
}
export default UserDefaultIcon;
