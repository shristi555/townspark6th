import { type AppUser } from "@/lib/auth/user_class";
import { cn } from "@/lib/utils";

import { AppImage } from "./app-image";

interface UserAvatarProps {
	user: Pick<AppUser, "image" | "name"> | null | undefined;
	height?: number;
	width?: number;
	className?: string;
}

export function UserAvatar({ user, height = 30, width = 30, className }: UserAvatarProps) {
	const name = user?.name?.trim() || "";
	const initial = name ? name.charAt(0).toUpperCase() : "U";
	const hasImage = Boolean(user?.image);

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
					src={user?.image}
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
