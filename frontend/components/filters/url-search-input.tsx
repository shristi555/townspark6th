"use client";

import { Loader2, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface UrlSearchInputProps {
	paramName?: string;
	placeholder?: string;
	debounceTime?: number;
	className?: string;
}

interface SearchFormValues {
	query: string;
}

export function UrlSearchInput({
	paramName = "searchQuery",
	placeholder = "Search...",
	debounceTime = 400,
	className,
}: UrlSearchInputProps) {
	const { searchParams, isPending, updateParams } = useUrlFilters();
	const urlValue = searchParams.get(paramName) ?? "";

	const urlValueRef = useRef(urlValue);
	urlValueRef.current = urlValue;

	const form = useForm<SearchFormValues>({
		defaultValues: { query: urlValue },
	});

	// Sync external URL changes (e.g. Clear filters, Back/Forward) into RHF
	useEffect(() => {
		if (form.getValues("query") !== urlValue) {
			form.reset({ query: urlValue });
		}
	}, [form, urlValue]);

	// Push debounced RHF changes into URL searchParams
	useEffect(() => {
		const subscription = form.watch((values) => {
			const next = (values.query ?? "").trim();
			if (next === urlValueRef.current) return;
			updateParams({ [paramName]: next || null });
		});

		return () => subscription.unsubscribe();
	}, [form, paramName, updateParams]);

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
			}}
			role="search"
			className={cn("relative w-full", className)}>
			<div className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
				{isPending ? (
					<Loader2 className="size-4 animate-spin" aria-hidden="true" />
				) : (
					<Search className="size-4" aria-hidden="true" />
				)}
			</div>
			<TextInput
				name="query"
				control={form.control}
				debounceTime={debounceTime}
				showClearIcon
				placeholder={placeholder}
				aria-label={placeholder}
				className="h-10 rounded-lg border-light-outline bg-light-surface-container pl-9 text-light-on-surface placeholder:text-light-on-surface-variant/70 dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface dark:placeholder:text-dark-on-surface-variant/70"
			/>
		</form>
	);
}

export default UrlSearchInput;
