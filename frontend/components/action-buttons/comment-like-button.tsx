"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Heart } from "lucide-react";
import { useState } from "react";

import { CommentsService } from "@/lib/services/comments-service";

export interface CommentLikeButtonProps {
	id: string;
	initialLikes?: number;
	isLiked?: boolean;
}

export default function CommentLikeButton({
	id,
	initialLikes = 0,
	isLiked = false,
}: CommentLikeButtonProps) {
	const [liked, setLiked] = useState(isLiked);
	const [likes, setLikes] = useState(initialLikes);

	const { isPending, execute } = useEdenAction({
		action: async () => {
			const res = await CommentsService.toggleLike(id);
			return res;
		},
		onSuccess: (data: ToggleLikeResponse) => {
			setLiked(data.isLiked);
		},
		onError: () => {
			setLiked(isLiked);
			setLikes(initialLikes);
		},
		label: "Issue Like Button",
	});

	const handleLikeClick = () => {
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
