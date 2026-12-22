import { cn } from "@/lib/utils";

import { AppImage } from "./app-image";

interface UserAvatarProps {
	user: UserProfile | null | undefined;
	height?: number;
	width?: number;
	className?: string;
}

function checkImage(user: UserProfile | null | undefined): user is UserProfile & { image: string } {
	return Boolean(user?.image);
}

export function UserAvatar({ user, height = 30, width = 30, className }: UserAvatarProps) {
	const name = user?.name?.trim() || "";
	const initial = name ? name.charAt(0).toUpperCase() : "U";
	const hasImage = checkImage(user);

	const fontSize = Math.max(11, Math.floor(Math.min(width, height) * 0.42));

	return (
		<div
			role="img"
			aria-label={name ? `${name}'s avatar` : "User avatar"}
			style={{ width, height }}
			className={cn(
				"relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary ring-1 ring-primary/15",
				className,
			)}>
			{/* Base layer: Always rendered so it shows immediately while loading or if the image fails */}
			<span
				style={{ fontSize }}
				aria-hidden="true"
				className="font-semibold leading-none tracking-tight">
				{initial}
			</span>

			{/* Top layer: Covers the initial once loaded; hidden cleanly by the browser if broken */}
			{hasImage && (
				<AppImage
					src={user.image}
					alt=""
					width={width}
					height={height}
					sizes={`${Math.max(width, height)}px`}
					quality={75}
					className="absolute inset-0 h-full w-full object-cover"
				/>
			)}
		</div>
	);
}

export default UserAvatar;
