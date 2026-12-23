import type { SVGProps } from "react";

export function ClearIcon(props: SVGProps<SVGSVGElement>) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1em"
			height="1em"
			viewBox="0 0 16 16"
			{...props}>
			{/* Icon from Charm Icons by Jay Newey - https://github.com/jaynewey/charm-icons/blob/main/LICENSE */}
			<path
				fill="none"
				stroke="#888888"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="1.5"
				d="m11.25 4.75-6.5 6.5m0-6.5 6.5 6.5"
			/>
		</svg>
	);
}
export default ClearIcon;
