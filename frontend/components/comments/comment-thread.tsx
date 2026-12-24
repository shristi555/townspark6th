import { ChevronDown } from "lucide-react";

import UserAvatar from "../image/avatar";
import { CommentDeleteButton, CommentReplyBar } from "./comment-actions";
import { formatRelativeTime } from "./comment-types";

interface CommentThreadProps {
	comments: IssueCommentDetails[];
	currentUserId?: string | null;
	// onToggleLike: (commentId: string) => Promise<void>;
	onDeleteComment?: (commentId: string) => Promise<void>;
	onCreateReply?: (parentId: string, issueId: string, body: string) => Promise<void>;
}

export function CommentThread({
	comments,
	currentUserId,
	// onToggleLike,
	onDeleteComment,
	onCreateReply,
}: CommentThreadProps) {
	if (comments.length === 0) return null;

	return (
		<ol className="flex flex-col gap-5">
			{comments.map((comment) => {
				const hasReplies = comment.replies.length > 0;
				const isOwner = currentUserId === comment.userId;

				return (
					<li key={comment.id} className="flex flex-col">
						{/* Top-Level Comment Node */}
						<article className="relative flex gap-3">
							{/* Vertical trunk running from below parent avatar down into replies */}
							{hasReplies && (
								<span
									aria-hidden="true"
									className="pointer-events-none absolute left-[18px] top-10 bottom-0 border-l border-border"
								/>
							)}

							<div className="relative z-10 h-9 w-9 shrink-0">
								<UserAvatar user={comment.author} />
							</div>

							<div className="min-w-0 flex-1 pb-1">
								<header className="flex items-center justify-between gap-2">
									<div className="flex min-w-0 items-baseline gap-2">
										<span className="truncate text-xs font-semibold text-foreground">
											{comment.author.name}
										</span>
										<time
											dateTime={new Date(comment.createdAt).toISOString()}
											className="shrink-0 font-mono text-xs font-medium text-muted-foreground">
											{formatRelativeTime(comment.createdAt)}
										</time>
									</div>

									{isOwner && (
										<CommentDeleteButton
											commentId={comment.id}
											onDelete={onDeleteComment}
										/>
									)}
								</header>

								<p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
									{comment.body}
								</p>

								{/* Action Bar: Like + Reply (opens inline input directly below) */}
								<CommentReplyBar
									parentId={comment.id}
									issueId={comment.issueId}
									onCreateReply={onCreateReply}
								/>
							</div>
						</article>

						{/* 1-Level Replies with Native <details> Toggle + Curved Branch Spine */}
						{hasReplies && (
							<details open className="group">
								<summary className="relative flex cursor-pointer list-none items-center gap-1.5 py-1.5 pl-11 text-xs font-medium text-primary select-none [&::-webkit-details-marker]:hidden">
									{/* Continues spine straight down when expanded */}
									<span
										aria-hidden="true"
										className="pointer-events-none absolute left-[18px] top-0 bottom-0 hidden border-l border-border group-open:block"
									/>
									{/* Curved branch into the toggle label */}
									<span
										aria-hidden="true"
										className="pointer-events-none absolute left-[18px] top-0 h-[16px] w-[22px] rounded-bl-[12px] border-b border-l border-border"
									/>
									<span>
										{comment.replies.length}{" "}
										{comment.replies.length === 1 ? "reply" : "replies"}
									</span>
									<ChevronDown
										className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180"
										aria-hidden="true"
									/>
								</summary>

								<ol className="flex flex-col">
									{comment.replies.map((reply, index) => {
										const isLast = index === comment.replies.length - 1;
										const isReplyOwner = currentUserId === reply.userId;

										return (
											<li
												key={reply.id}
												className="relative flex gap-2.5 pl-11 pt-3">
												{/* Straight trunk for all replies except the last */}
												{!isLast && (
													<span
														aria-hidden="true"
														className="pointer-events-none absolute left-[18px] top-0 bottom-0 border-l border-border"
													/>
												)}

												{/* Curved branch pointing into this reply's avatar center */}
												<span
													aria-hidden="true"
													className="pointer-events-none absolute left-[18px] top-0 h-[26px] w-[22px] rounded-bl-[14px] border-b border-l border-border"
												/>

												<div className="relative z-10 h-7 w-7 shrink-0">
													<UserAvatar user={reply.author} />
												</div>

												<div className="min-w-0 flex-1">
													<header className="flex items-center justify-between gap-2">
														<div className="flex min-w-0 items-baseline gap-2">
															<span className="truncate text-xs font-semibold text-foreground">
																{reply.author.name}
															</span>
															<time
																dateTime={new Date(
																	reply.createdAt,
																).toISOString()}
																className="shrink-0 font-mono text-xs font-medium text-muted-foreground">
																{formatRelativeTime(
																	reply.createdAt,
																)}
															</time>
														</div>

														{isReplyOwner && (
															<CommentDeleteButton
																commentId={reply.id}
																onDelete={onDeleteComment}
															/>
														)}
													</header>

													<p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground">
														{reply.body}
													</p>
												</div>
											</li>
										);
									})}
								</ol>
							</details>
						)}
					</li>
				);
			})}
		</ol>
	);
}
