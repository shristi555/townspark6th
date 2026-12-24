"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { useAuth } from "@providers/auth-provider";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { IssuesService } from "@/lib/services/issue-service";

export interface IssueLikeButtonProps {
	id: string;
	initialLikes?: number;
	isLiked?: boolean;
}

export default function LikeButton({
	id,
	initialLikes = 0,
	isLiked = false,
}: IssueLikeButtonProps) {
	const [liked, setLiked] = useState(isLiked);
	const [likes, setLikes] = useState(initialLikes);

	const { user } = useAuth();

	const { isPending, execute } = useEdenAction({
		action: async () => {
			const res = await IssuesService.toggleLike(id);
			return res;
		},
		onSuccess: (data: ToggleLikeResponse) => {
			setLiked(data.isLiked);
			setLikes(data.newLikes);
		},
		onError: () => {
			setLiked(isLiked);
			setLikes(initialLikes);
		},
		label: "Issue Like Button",
	});

	const handleLikeClick = () => {
		if (!user.isLoggedIn()) {
			toast.warning(`You must be logged in, `);
			return;
		}

		setLiked((prev) => !prev);
		setLikes((prev) => (liked ? prev - 1 : prev + 1));

		execute();
	};

	return (
		<div>
			<button
				onClick={handleLikeClick}
				disabled={isPending}
				className={`flex items-center gap-1.5 text-sm font-bold transition-all ${
					liked ? "text-red-500" : "text-muted-foreground hover:text-red-500"
				}`}>
				<Heart
					className={`w-4 h-4 transition-transform active:scale-125 ${
						liked ? "fill-red-500 text-red-500" : "text-muted-foreground"
					}`}
				/>
				<span>{likes}</span>
			</button>
		</div>
	);
}
