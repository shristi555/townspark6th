import { type AppUser } from "@/lib/auth/user_class";
import { getImageUrl } from "@/lib/image/get-image-url";
import UserDefaultIcon from "@icons/user-default-icon";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
	user: AppUser | Author; // both have property of image and name so they are compatible
	height?: number;
	width?: number;
	className?: string;
}

function UserAvatar(props: UserAvatarProps) {
	const { user, height = 30, width = 30, className } = props;
	const avatarUrl = user.image ? getImageUrl(user.image) : undefined;
	const name = user.name ?? "User";

	return (
		<Avatar className={cn(`w-[${width}px] h-[${height}px]`, className)}>
			<AvatarImage src={avatarUrl} />
			<AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
				<UserDefaultIcon />
			</AvatarFallback>
		</Avatar>
	);
}

export default UserAvatar;
