// oxlint-disable promise/prefer-await-to-then
"use client";

import { urlToFile } from "@api/images/image-download";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import * as React from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";
import { toast } from "sonner";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
	FileInput,
	FileUploader,
	FileUploaderContent,
	FileUploaderItem,
} from "@/components/ui/image-upload";
import { cn } from "@/lib/utils";

const STATIC_SPINNER = <Loader2 className="size-6 animate-spin text-primary" />;

const CLOUD_SVG = (
	<svg
		className="w-8 h-8 mb-3 text-primary"
		aria-hidden="true"
		xmlns="http://www.w3.org/2000/svg"
		fill="none"
		viewBox="0 0 20 16">
		<path
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="2"
			d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
		/>
	</svg>
);

/**
 * Leak-free object URL manager:
 * Revokes URLs immediately when files are replaced and unmounts cleanly.
 */
function useFilePreviews(files: readonly File[]): readonly string[] {
	const urlMapRef = React.useRef<Map<File, string>>(new Map());
	const [previews, setPreviews] = React.useState<string[]>([]);

	React.useEffect(() => {
		const map = urlMapRef.current;
		const active = new Set(files);

		// Revoke URLs for files that were removed
		for (const [file, url] of map) {
			if (!active.has(file)) {
				URL.revokeObjectURL(url);
				map.delete(file);
			}
		}

		// Generate URLs for newly added files
		const nextPreviews = files.map((file) => {
			let url = map.get(file);
			if (!url) {
				url = URL.createObjectURL(file);
				map.set(file, url);
			}
			return url;
		});

		setPreviews(nextPreviews);
	}, [files]);

	React.useEffect(() => {
		return () => {
			for (const url of urlMapRef.current.values()) {
				URL.revokeObjectURL(url);
			}
			urlMapRef.current.clear();
		};
	}, []);

	return previews;
}

interface BaseImageInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	multiple: boolean;
	maxFiles?: number;
	initialData?: string | string[] | null;

	skipImageCompression?: boolean;
	maxSizeMB?: number;
}

const MAX_FILE_SIZE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB) || 20;

export function BaseImageInput<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
>({
	name,
	control,
	label,
	description,
	multiple,
	maxFiles = 15,
	initialData,
	maxSizeMB = MAX_FILE_SIZE_MB,
	skipImageCompression = false,
}: BaseImageInputProps<TFieldValues, TName>) {
	const { field, fieldState } = useController({ name, control });
	const [isLoadingInitial, setIsLoadingInitial] = React.useState(false);
	const loadedPathRef = React.useRef<string>("");

	// 1. Initial raw relative string -> RHF gets native File instance
	React.useEffect(() => {
		const raw = initialData ?? (typeof field.value === "string" ? field.value : null);
		if (!raw) return;

		const paths = Array.isArray(raw)
			? raw.filter((p): p is string => typeof p === "string" && Boolean(p.trim()))
			: typeof raw === "string" && raw.trim()
				? [raw.trim()]
				: [];

		if (paths.length === 0) return;

		const pathKey = paths.join("|");
		if (loadedPathRef.current === pathKey) return;

		const ac = new AbortController();
		setIsLoadingInitial(true);

		Promise.all(paths.map((p) => urlToFile(p, ac.signal)))
			.then((loadedFiles) => {
				if (ac.signal.aborted) return;
				loadedPathRef.current = pathKey;
				// Form receives File instance(s), ensuring on submit only File is sent
				field.onChange(multiple ? loadedFiles : (loadedFiles[0] ?? null));
			})
			.catch(() => {
				if (!ac.signal.aborted) toast.error("Failed to load existing image.");
			})
			.finally(() => {
				if (!ac.signal.aborted) setIsLoadingInitial(false);
			});

		return () => ac.abort();
	}, [initialData, field.value, multiple, field.onChange]);

	function isFile(value: unknown): value is File {
		return value instanceof File;
	}

	const files = React.useMemo<File[]>(() => {
		const value: unknown = field.value;

		if (isFile(value)) {
			return [value];
		}

		if (Array.isArray(value)) {
			return value.filter(isFile);
		}

		return [];
	}, [field.value]);

	const previews = useFilePreviews(files);

	const handleValueChange = React.useCallback(
		(newFiles: File[] | null) => {
			if (multiple) {
				field.onChange(newFiles ?? []);
			} else {
				field.onChange(newFiles && newFiles.length > 0 ? newFiles[0] : null);
			}
		},
		[multiple, field.onChange],
	);

	return (
		<Field data-invalid={fieldState.invalid}>
			<FieldLabel htmlFor={field.name}>{label}</FieldLabel>

			<FileUploader
				maxSizeMB={maxSizeMB}
				value={files}
				onValueChange={handleValueChange}
				dropzoneOptions={{ maxFiles }}
				skipImageCompression={skipImageCompression}
				className={cn(
					"relative rounded-lg p-2 w-full mx-auto",
					fieldState.invalid && "border border-destructive",
				)}>
				<FileInput className="outline-dashed bg-muted outline-2 outline-primary/40 relative">
					<div className="flex items-center justify-center flex-col pt-3 pb-4 w-full select-none">
						{CLOUD_SVG}
						<p className="mb-1 text-sm text-primary">
							<span className="font-semibold">Click to upload</span> or drag and drop
						</p>
						<p className="text-xs text-primary">
							{multiple
								? "SVG, PNG, JPG, WEBP, GIF or AVIF"
								: "JPEG, PNG, WEBP, GIF or AVIF"}
						</p>
					</div>

					{isLoadingInitial && (
						<div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-xs rounded-lg gap-2 z-10 select-none">
							{STATIC_SPINNER}
							<p className="text-xs text-muted-foreground font-medium">
								Loading existing image...
							</p>
						</div>
					)}
				</FileInput>

				{files.length > 0 && !isLoadingInitial && (
					<FileUploaderContent
						className={cn("mt-4 flex-wrap gap-2", multiple ? "flex flex-row" : "flex")}>
						{files.map((file, i) => {
							const preview = previews[i];
							if (!preview) return null;

							return (
								<FileUploaderItem
									key={preview}
									index={i}
									className="size-24 p-0 rounded-md overflow-hidden border">
									<Image
										src={preview}
										alt={file.name}
										height={96}
										width={96}
										unoptimized
										className="size-24 rounded-md object-cover bg-primary"
									/>
								</FileUploaderItem>
							);
						})}
					</FileUploaderContent>
				)}
			</FileUploader>

			{description && <FieldDescription>{description}</FieldDescription>}
			{fieldState.error && <FieldError errors={[fieldState.error]} />}
		</Field>
	);
}
