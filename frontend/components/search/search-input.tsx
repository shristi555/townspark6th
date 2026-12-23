"use client";

import { Loader2, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useTransition } from "react";

import { BaseInput } from "../inputs/keyboard-inputs/base-input";
import { buildNextSearchUrl, toFilterString } from "./search-url";

const IGNORED_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

interface SearchInputProps {
	initialQuery?: string | null;
	placeholder: string;
	preservedParams: Record<string, EnumValue | null | undefined>;
}

export function SearchInput({ initialQuery, placeholder, preservedParams }: SearchInputProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();
	const inputRef = useRef<HTMLInputElement | null>(null);

	const currentQueryString = searchParams.toString();

	const commitQuery = useCallback(
		(value: string) => {
			const nextUrl = buildNextSearchUrl(pathname, currentQueryString, {
				searchQuery: value,
			});
			if (!nextUrl) return;

			startTransition(() => {
				router.replace(nextUrl, { scroll: false });
			});
		},
		[pathname, currentQueryString, router],
	);

	// Global keyboard shortcuts: Cmd/Ctrl+K and "/"
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const tag = event.target instanceof HTMLElement ? event.target.tagName : "";

			if (
				((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") ||
				(!IGNORED_TAGS.has(tag) && event.key === "/")
			) {
				event.preventDefault();
				inputRef.current?.focus();
			}
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (event) => {
		if (event.key !== "Escape") return;
		if (event.currentTarget.value) {
			commitQuery("");
		} else {
			event.currentTarget.blur();
		}
	};

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// BaseInput's capture-phase submit listener flushes any pending debounce automatically.
		commitQuery(inputRef.current?.value ?? "");
	};

	return (
		<form method="GET" onSubmit={handleSubmit} className="flex-1">
			{Object.entries(preservedParams).map(([key, val]) => {
				const serialized = toFilterString(val);
				return serialized ? (
					<input key={key} type="hidden" name={key} value={serialized} />
				) : null;
			})}

			<BaseInput
				ref={inputRef}
				name="searchQuery"
				value={initialQuery ?? ""}
				onValueChange={commitQuery}
				onKeyDown={handleKeyDown}
				debounceTime={300}
				showClearIcon
				placeholder={placeholder}
				aria-label={placeholder}
				autoComplete="off"
				startIcon={
					isPending ? (
						<Loader2 className="size-4 animate-spin text-primary" />
					) : (
						<Search className="size-4" />
					)
				}
			/>
		</form>
	);
}
