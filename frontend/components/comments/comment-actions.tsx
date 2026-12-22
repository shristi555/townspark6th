"use client";

import { ThumbsUp, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";

interface CommentLikeButtonProps {
	commentId: string;
	initialCount: number;
	initialLiked: boolean;
	onToggleLike: (commentId: string) => Promise<void>;
}

export function CommentLikeButton({
	commentId,
	initialCount,
	initialLiked,
	onToggleLike,
}: CommentLikeButtonProps) {
	const [liked, setLiked] = useState(initialLiked);
	const [count, setCount] = useState(initialCount);
	const [isPending, startTransition] = useTransition();

	function handleClick() {
		const nextLiked = !liked;
		setLiked(nextLiked);
		setCount((c) => c + (nextLiked ? 1 : -1));

		startTransition(async () => {
			try {
				await onToggleLike(commentId);
			} catch {
				setLiked(!nextLiked);
				setCount((c) => c + (nextLiked ? -1 : 1));
			}
		});
	}

	return (
		<button
			type="button"
			disabled={isPending}
			aria-pressed={liked}
			onClick={handleClick}
			className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-mono text-mono-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
				liked
					? "text-light-primary dark:text-dark-primary"
					: "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
			}`}>
			<ThumbsUp className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
			{count > 0 && <span>{count}</span>}
		</button>
	);
}

interface CommentDeleteButtonProps {
	commentId: string;
	onDelete?: (commentId: string) => Promise<void>;
}

export function CommentDeleteButton({ commentId, onDelete }: CommentDeleteButtonProps) {
	const [isPending, startTransition] = useTransition();

	function handleDelete() {
		startTransition(async () => {
			// await onDelete(commentId);
		});
	}

	return (
		<button
			type="button"
			disabled={isPending}
			aria-label="Delete comment"
			title="Delete comment"
			onClick={handleDelete}
			className="shrink-0 rounded-md p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
			<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
		</button>
	);
}

interface CommentReplyBarProps {
	parentId: string;
	issueId: string;
	// currently like button has no implementation in future comments may get likes feature too so we keep it commented
	// likeButton: ReactNode;
	onCreateReply?: (parentId: string, issueId: string, body: string) => Promise<void>;
}

export function CommentReplyBar({
	parentId,
	issueId,
	// likeButton,
	onCreateReply,
}: CommentReplyBarProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [isPending, startTransition] = useTransition();
	const inputRef = useRef<HTMLInputElement>(null);

	function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const value = inputRef.current?.value.trim();
		if (!value) return;

		startTransition(async () => {
			// await onCreateReply(parentId, issueId, value);
			if (inputRef.current) inputRef.current.value = "";
			setIsOpen(false);
		});
	}

	return (
		<div className="mt-1.5 flex flex-col gap-2">
			<div className="flex items-center gap-3">
				{/* {likeButton} */}
				<button
					type="button"
					aria-expanded={isOpen}
					onClick={() => setIsOpen((prev) => !prev)}
					className="rounded-full px-2.5 py-1 font-label text-label-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
					Reply
				</button>
			</div>

			{isOpen && (
				<form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
					<input
						ref={inputRef}
						type="text"
						autoFocus
						required
						disabled={isPending}
						placeholder="Write a reply..."
						aria-label="Write a reply"
						className="min-w-0 flex-1 border-b border-light-outline dark:border-dark-outline bg-transparent py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
					/>
					<button
						type="button"
						disabled={isPending}
						onClick={() => setIsOpen(false)}
						className="rounded-full px-3 py-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface">
						Cancel
					</button>
					<button
						type="submit"
						disabled={isPending}
						className="rounded-full bg-light-primary dark:bg-dark-primary px-3.5 py-1 font-label text-label-sm font-medium text-white disabled:opacity-50">
						{isPending ? "Posting..." : "Reply"}
					</button>
				</form>
			)}
		</div>
	);
}
