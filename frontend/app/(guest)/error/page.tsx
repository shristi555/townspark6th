import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "Unable to Create Account | Unseen Nepal",
	description: "We could not complete your account creation. Please try again.",
};

export default async function GuestErrorPage() {
	return (
		<section className="mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center text-card-foreground shadow-sm sm:p-10">
			<div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="h-8 w-8">
					<circle cx="12" cy="12" r="10" />
					<path d="m15 9-6 6" />
					<path d="m9 9 6 6" />
				</svg>
			</div>

			<h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
				Something Went Wrong
			</h1>

			<p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
				We were unable to complete your account creation. Please try signing up again, or head
				back to the home page.
			</p>

			<div className="mt-8 flex flex-wrap items-center justify-center gap-3">
				<Link
					href="/signup"
					className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
					Try Again
				</Link>
				<Link
					href="/"
					className="inline-flex items-center justify-center rounded-lg border border-border bg-secondary px-6 py-3 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
					Back to Home
				</Link>
			</div>
		</section>
	);
}

