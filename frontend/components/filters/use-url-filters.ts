"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

export type ParamUpdates = Record<string, string | null | undefined>;

export interface UpdateParamsOptions {
	/** Reset `page` back to 1 (deletes `page` param). Defaults to `true`. */
	resetPage?: boolean;
	/** Navigation mode. Defaults to `"replace"` for filters; use `"push"` for pagination. */
	history?: "replace" | "push";
	/** Scroll to top on navigation. Defaults to `false` for filters. */
	scroll?: boolean;
}

export function useUrlFilters() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();

	const buildHref = useCallback(
		(updates: ParamUpdates, resetPage = false): string => {
			const next = new URLSearchParams(searchParams.toString());

			if (resetPage) {
				next.delete("page");
			}

			for (const [key, value] of Object.entries(updates)) {
				if (value === null || value === undefined || value.trim() === "") {
					next.delete(key);
				} else if (key === "page" && value === "1") {
					next.delete("page");
				} else {
					next.set(key, value);
				}
			}

			const qs = next.toString();
			return qs ? `${pathname}?${qs}` : pathname;
		},
		[pathname, searchParams],
	);

	const updateParams = useCallback(
		(updates: ParamUpdates, options: UpdateParamsOptions = {}) => {
			const { resetPage = true, history = "replace", scroll = false } = options;
			const href = buildHref(updates, resetPage);

			startTransition(() => {
				if (history === "push") {
					router.push(href, { scroll });
				} else {
					router.replace(href, { scroll });
				}
			});
		},
		[buildHref, router],
	);

	const clearParams = useCallback(
		(keys: readonly string[]) => {
			const updates: ParamUpdates = { page: null };
			for (const key of keys) {
				updates[key] = null;
			}
			updateParams(updates, { resetPage: true, history: "replace", scroll: false });
		},
		[updateParams],
	);

	return {
		searchParams,
		isPending,
		buildHref,
		updateParams,
		clearParams,
	};
}
