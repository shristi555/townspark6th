"use client";

import { getImageUrl } from "@/lib/image/get-image-url";
import { Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import * as React from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";
import { toast } from "sonner";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

import {
	IMAGE_CONFIG,
	type ImageUpdate,
	INPUT_ACCEPT_ATTR,
	isImageUpdate,
} from "../../../lib/image/config";
import { processImages } from "../../../lib/image/process-image";
import { getFileKey, useFilePreviews } from "../../../lib/image/use-image-previews";
import { DropzonePrompt } from "./image-field-shell";

const STATIC_SPINNER = <Loader2 className="size-6 animate-spin text-primary" />;
const STATIC_TRASH_ICON = <Trash2 className="size-3" />;
const EMPTY_IMAGE_UPDATE: Readonly<ImageUpdate> = Object.freeze({
	removedKeys: [],
	newImages: [],
});

interface PreviewItem {
	key: string;
	src: string | null;
	alt: string;
	onRemove: () => void;
}

interface ImageDropzoneProps {
	id: string;
	multiple: boolean;
	disabled: boolean;
	isProcessing: boolean;
	invalid: boolean;
	onFiles: (files: File[]) => void;
	children: React.ReactNode;
}

/**
 * Zero-dependency accessible native dropzone (replaces react-dropzone since
 * Zod in `processImages` is the single source of truth for validation).
 */
function ImageDropzone({
	id,
	multiple,
	disabled,
	isProcessing,
	invalid,
	onFiles,
	children,
}: ImageDropzoneProps) {
	const inputRef = React.useRef<HTMLInputElement>(null);
	const dragDepthRef = React.useRef(0);
	const [isDragActive, setIsDragActive] = React.useState(false);

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const fileList = e.target.files;
		if (fileList && fileList.length > 0) {
			onFiles(Array.from(fileList));
		}
		// Reset so selecting the same file again fires onChange
		e.target.value = "";
	};

	const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
		if (disabled) return;
		dragDepthRef.current += 1;
		setIsDragActive(true);
	};

	const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
	};

	const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
		dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
		if (dragDepthRef.current === 0) {
			setIsDragActive(false);
		}
	};

	const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
		dragDepthRef.current = 0;
		setIsDragActive(false);
		if (disabled) return;
		const dropped = Array.from(e.dataTransfer.files);
		if (dropped.length > 0) {
			onFiles(dropped);
		}
	};

	const handleClick = () => {
		if (!disabled) {
			inputRef.current?.click();
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
		if (!disabled && (e.key === "Enter" || e.key === " ")) {
			e.preventDefault();
			inputRef.current?.click();
		}
	};

	return (
		<div
			role="button"
			tabIndex={disabled ? -1 : 0}
			aria-disabled={disabled}
			aria-invalid={invalid}
			onClick={handleClick}
			onKeyDown={handleKeyDown}
			onDragEnter={handleDragEnter}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			className={cn(
				"relative w-full rounded-lg border-2 border-dashed bg-muted p-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				isDragActive
					? "border-primary bg-primary/5"
					: "border-primary/40 hover:border-primary/70",
				invalid && "border-destructive",
				disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
			)}>
			<input
				ref={inputRef}
				id={id}
				type="file"
				accept={INPUT_ACCEPT_ATTR}
				multiple={multiple}
				disabled={disabled}
				onChange={handleInputChange}
				className="sr-only"
			/>
			{children}

			{isProcessing && (
				<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-background/80 backdrop-blur-xs">
					{STATIC_SPINNER}
					<p className="text-xs font-medium text-muted-foreground">Processing...</p>
				</div>
			)}
		</div>
	);
}

interface ImagePreviewGridProps {
	items: readonly PreviewItem[];
	multiple: boolean;
	disabled: boolean;
}

function ImagePreviewGrid({ items, multiple, disabled }: ImagePreviewGridProps) {
	if (items.length === 0) return null;

	return (
		<div className={cn("flex flex-wrap gap-2", !multiple && "w-fit")}>
			{items.map((item) => (
				<div key={item.key} className="relative size-24 overflow-hidden rounded-md border">
					{item.src ? (
						<Image
							src={item.src}
							alt={item.alt}
							width={96}
							height={96}
							unoptimized
							loading="lazy"
							decoding="async"
							className="size-24 object-cover"
						/>
					) : (
						<div className="size-24 animate-pulse bg-muted" />
					)}
					<button
						type="button"
						disabled={disabled}
						onClick={item.onRemove}
						aria-label={`Remove ${item.alt}`}
						className="absolute top-1 right-1 rounded-sm bg-primary p-1 text-background hover:bg-destructive transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
						{STATIC_TRASH_ICON}
					</button>
				</div>
			))}
		</div>
	);
}

interface BatchProcessorOptions {
	multiple: boolean;
	maxFiles: number;
	maxInputSizeMB: number;
	maxCompressedSizeMB: number;
	skipCompression: boolean;
}

function useImageBatchProcessor({
	multiple,
	maxFiles,
	maxInputSizeMB,
	maxCompressedSizeMB,
	skipCompression,
}: BatchProcessorOptions) {
	const [isProcessing, setIsProcessing] = React.useState(false);
	const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
	const mountedRef = React.useRef(true);
	const abortRef = React.useRef<AbortController | null>(null);
	const toastIdRef = React.useRef<string | number | null>(null);

	React.useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			abortRef.current?.abort();
			abortRef.current = null;
			if (toastIdRef.current !== null) {
				toast.dismiss(toastIdRef.current);
				toastIdRef.current = null;
			}
		};
	}, []);

	const clearValidationErrors = React.useCallback(() => {
		setValidationErrors([]);
	}, []);

	const processBatch = React.useCallback(
		async (droppedFiles: File[], remainingSlots: number): Promise<File[]> => {
			if (droppedFiles.length === 0) return [];

			const batchErrors: string[] = [];

			// Enforce remaining slot budget BEFORE decoding/compressing any files
			if (remainingSlots <= 0) {
				const msg = `Maximum of ${maxFiles} image${maxFiles === 1 ? "" : "s"} reached.`;
				batchErrors.push(msg);
				toast.error(msg);
				setValidationErrors(batchErrors);
				return [];
			}

			let filesToProcess = droppedFiles;
			if (droppedFiles.length > remainingSlots) {
				const msg = multiple
					? `You can upload at most ${maxFiles} images (${remainingSlots} slot${remainingSlots === 1 ? "" : "s"} remaining).`
					: "Only 1 image is allowed.";
				batchErrors.push(msg);
				toast.error(msg);
				filesToProcess = droppedFiles.slice(0, remainingSlots);
			}

			abortRef.current?.abort();
			const ac = new AbortController();
			abortRef.current = ac;

			setValidationErrors(batchErrors);
			setIsProcessing(true);
			const toastId = toast.loading("Processing image...");
			toastIdRef.current = toastId;

			try {
				const { files: processed, errors } = await processImages(filesToProcess, {
					maxInputSizeMB,
					maxCompressedSizeMB,
					skipCompression,
					signal: ac.signal,
				});

				if (!mountedRef.current || ac.signal.aborted) {
					return [];
				}

				for (const err of errors) {
					toast.error(err);
				}

				setValidationErrors([...batchErrors, ...errors]);
				return processed;
			} finally {
				toast.dismiss(toastId);
				if (toastIdRef.current === toastId) {
					toastIdRef.current = null;
				}
				if (mountedRef.current && abortRef.current === ac) {
					setIsProcessing(false);
					abortRef.current = null;
				}
			}
		},
		[multiple, maxFiles, maxInputSizeMB, maxCompressedSizeMB, skipCompression],
	);

	return {
		isProcessing,
		validationErrors,
		clearValidationErrors,
		processBatch,
	};
}

function normalizeExistingKeys(existingKeys?: readonly string[] | string | null): string[] {
	if (!existingKeys) return [];
	const rawList = typeof existingKeys === "string" ? [existingKeys] : existingKeys;
	const seen = new Set<string>();
	const result: string[] = [];
	for (const key of rawList) {
		const trimmed = key.trim();
		if (trimmed && !seen.has(trimmed)) {
			seen.add(trimmed);
			result.push(trimmed);
		}
	}
	return result;
}

interface BasePickerProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> {
	name: TName;
	control: Control<TFieldValues>;
	label?: string;
	description?: string;
	multiple?: boolean;
	maxFiles?: number;
	maxInputSizeMB?: number;
	maxCompressedSizeMB?: number;
	skipCompression?: boolean;
	children?: React.ReactNode;
	className?: string;
}

export type ImagePickerProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> = BasePickerProps<TFieldValues, TName>;

/**
 * Create-mode image input.
 * Stores `File | undefined` when `multiple={false}` or `File[]` when `multiple={true}`.
 */
export function ImagePicker<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
>({
	name,
	control,
	label,
	description,
	multiple = false,
	maxFiles = multiple ? IMAGE_CONFIG.defaultMaxFiles : 1,
	maxInputSizeMB = IMAGE_CONFIG.maxInputSizeMB,
	maxCompressedSizeMB = IMAGE_CONFIG.maxCompressedSizeMB,
	skipCompression = false,
	children,
	className,
}: ImagePickerProps<TFieldValues, TName>) {
	const { field, fieldState } = useController({ name, control });

	const files = React.useMemo<File[]>(() => {
		const val: unknown = field.value;
		if (val instanceof File) return [val];
		if (Array.isArray(val)) return val.filter((f): f is File => f instanceof File);
		return [];
	}, [field.value]);

	const filesRef = React.useRef(files);
	filesRef.current = files;

	const previewMap = useFilePreviews(files);
	const { isProcessing, validationErrors, clearValidationErrors, processBatch } =
		useImageBatchProcessor({
			multiple,
			maxFiles,
			maxInputSizeMB,
			maxCompressedSizeMB,
			skipCompression,
		});

	const isAtLimit = multiple && files.length >= maxFiles;
	const isDisabled = isAtLimit || isProcessing;

	const commitFiles = React.useCallback(
		(next: File[]) => {
			field.onChange(multiple ? next : (next[0] ?? undefined));
		},
		[multiple, field],
	);

	const removeAt = React.useCallback(
		(index: number) => {
			clearValidationErrors();
			commitFiles(filesRef.current.filter((_, i) => i !== index));
		},
		[clearValidationErrors, commitFiles],
	);

	const handleFiles = React.useCallback(
		async (droppedFiles: File[]) => {
			const remaining = multiple ? Math.max(0, maxFiles - filesRef.current.length) : 1;
			const processed = await processBatch(droppedFiles, remaining);
			if (processed.length === 0) return;

			if (multiple) {
				commitFiles([...filesRef.current, ...processed]);
			} else {
				const first = processed[0];
				if (first) commitFiles([first]);
			}
		},
		[multiple, maxFiles, processBatch, commitFiles],
	);

	const previewItems = React.useMemo<PreviewItem[]>(
		() =>
			files.map((file, i) => ({
				key: getFileKey(file),
				src: previewMap.get(file) ?? null,
				alt: file.name || `Upload ${i + 1}`,
				onRemove: () => removeAt(i),
			})),
		[files, previewMap, removeAt],
	);

	const mergedErrors = React.useMemo(() => {
		const list: Array<{ message?: string } | undefined> = [];
		if (fieldState.error) list.push(fieldState.error);
		for (const message of validationErrors) {
			list.push({ message });
		}
		return list;
	}, [fieldState.error, validationErrors]);

	const hasError = fieldState.invalid || validationErrors.length > 0;

	return (
		<Field data-invalid={hasError} className={className}>
			{label && <FieldLabel htmlFor={field.name}>{label}</FieldLabel>}

			<div className="grid w-full gap-2">
				<ImageDropzone
					id={field.name}
					multiple={multiple}
					disabled={isDisabled}
					isProcessing={isProcessing}
					invalid={hasError}
					onFiles={(dropped) => {
						void handleFiles(dropped);
					}}>
					{children ?? <DropzonePrompt multiple={multiple} />}
				</ImageDropzone>

				<ImagePreviewGrid
					items={previewItems}
					multiple={multiple}
					disabled={isProcessing}
				/>
			</div>

			{description && <FieldDescription>{description}</FieldDescription>}
			{mergedErrors.length > 0 && <FieldError errors={mergedErrors} />}
		</Field>
	);
}

export interface ImageUpdatePickerProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> extends BasePickerProps<TFieldValues, TName> {
	/** Existing backend CDN storage key(s) already saved on the entity */
	existingKeys?: readonly string[] | string | null;
	/** Converts a backend storage key into a renderable URL (defaults to `getImageUrl`) */
	resolveKeyUrl?: (key: string) => string;
}

/**
 * Edit/update-mode image input.
 * Renders existing CDN storage keys directly without downloading them into Files,
 * and stores `{ removedKeys: string[], newImages: File[] }` in React Hook Form.
 */
export function ImageUpdatePicker<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
>({
	name,
	control,
	existingKeys,
	resolveKeyUrl = getImageUrl,
	label,
	description,
	multiple = false,
	maxFiles = multiple ? IMAGE_CONFIG.defaultMaxFiles : 1,
	maxInputSizeMB = IMAGE_CONFIG.maxInputSizeMB,
	maxCompressedSizeMB = IMAGE_CONFIG.maxCompressedSizeMB,
	skipCompression = false,
	children,
	className,
}: ImageUpdatePickerProps<TFieldValues, TName>) {
	const { field, fieldState } = useController({ name, control });

	const allExistingKeys = React.useMemo(
		() => normalizeExistingKeys(existingKeys),
		[existingKeys],
	);

	const currentUpdate = React.useMemo<Readonly<ImageUpdate>>(() => {
		const val: unknown = field.value;
		return isImageUpdate(val) ? val : EMPTY_IMAGE_UPDATE;
	}, [field.value]);

	const updateRef = React.useRef(currentUpdate);
	updateRef.current = currentUpdate;

	const visibleExistingKeys = React.useMemo(() => {
		if (allExistingKeys.length === 0) return [];
		const removedSet = new Set(currentUpdate.removedKeys);
		return allExistingKeys.filter((key) => !removedSet.has(key));
	}, [allExistingKeys, currentUpdate.removedKeys]);

	const visibleExistingRef = React.useRef(visibleExistingKeys);
	visibleExistingRef.current = visibleExistingKeys;

	const previewMap = useFilePreviews(currentUpdate.newImages);
	const { isProcessing, validationErrors, clearValidationErrors, processBatch } =
		useImageBatchProcessor({
			multiple,
			maxFiles,
			maxInputSizeMB,
			maxCompressedSizeMB,
			skipCompression,
		});

	const totalCount = visibleExistingKeys.length + currentUpdate.newImages.length;
	const isAtLimit = multiple && totalCount >= maxFiles;
	const isDisabled = isAtLimit || isProcessing;

	const commitUpdate = React.useCallback(
		(next: ImageUpdate) => {
			field.onChange(next);
		},
		[field],
	);

	const removeExistingKey = React.useCallback(
		(key: string) => {
			clearValidationErrors();
			const current = updateRef.current;
			if (current.removedKeys.includes(key)) return;
			commitUpdate({
				removedKeys: [...current.removedKeys, key],
				newImages: current.newImages,
			});
		},
		[clearValidationErrors, commitUpdate],
	);

	const removeNewAt = React.useCallback(
		(index: number) => {
			clearValidationErrors();
			const current = updateRef.current;
			commitUpdate({
				removedKeys: current.removedKeys,
				newImages: current.newImages.filter((_, i) => i !== index),
			});
		},
		[clearValidationErrors, commitUpdate],
	);

	const handleFiles = React.useCallback(
		async (droppedFiles: File[]) => {
			const current = updateRef.current;
			const activeCount = visibleExistingRef.current.length + current.newImages.length;
			const remaining = multiple ? Math.max(0, maxFiles - activeCount) : 1;

			const processed = await processBatch(droppedFiles, remaining);
			if (processed.length === 0) return;

			const latest = updateRef.current;
			if (multiple) {
				commitUpdate({
					removedKeys: latest.removedKeys,
					newImages: [...latest.newImages, ...processed],
				});
			} else {
				const first = processed[0];
				if (!first) return;
				const removedKeys = Array.from(
					new Set([...latest.removedKeys, ...allExistingKeys]),
				);
				commitUpdate({
					removedKeys,
					newImages: [first],
				});
			}
		},
		[multiple, maxFiles, allExistingKeys, processBatch, commitUpdate],
	);

	const previewItems = React.useMemo<PreviewItem[]>(() => {
		const remoteItems: PreviewItem[] = visibleExistingKeys.map((key) => ({
			key: `remote:${key}`,
			src: resolveKeyUrl(key),
			alt: key,
			onRemove: () => removeExistingKey(key),
		}));

		const localItems: PreviewItem[] = currentUpdate.newImages.map((file, i) => ({
			key: getFileKey(file),
			src: previewMap.get(file) ?? null,
			alt: file.name || `Upload ${i + 1}`,
			onRemove: () => removeNewAt(i),
		}));

		return [...remoteItems, ...localItems];
	}, [
		visibleExistingKeys,
		resolveKeyUrl,
		removeExistingKey,
		currentUpdate.newImages,
		previewMap,
		removeNewAt,
	]);

	const mergedErrors = React.useMemo(() => {
		const list: Array<{ message?: string } | undefined> = [];
		if (fieldState.error) list.push(fieldState.error);
		for (const message of validationErrors) {
			list.push({ message });
		}
		return list;
	}, [fieldState.error, validationErrors]);

	const hasError = fieldState.invalid || validationErrors.length > 0;

	return (
		<Field data-invalid={hasError} className={className}>
			{label && <FieldLabel htmlFor={field.name}>{label}</FieldLabel>}

			<div className="grid w-full gap-2">
				<ImageDropzone
					id={field.name}
					multiple={multiple}
					disabled={isDisabled}
					isProcessing={isProcessing}
					invalid={hasError}
					onFiles={(dropped) => {
						void handleFiles(dropped);
					}}>
					{children ?? <DropzonePrompt multiple={multiple} />}
				</ImageDropzone>

				<ImagePreviewGrid
					items={previewItems}
					multiple={multiple}
					disabled={isProcessing}
				/>
			</div>

			{description && <FieldDescription>{description}</FieldDescription>}
			{mergedErrors.length > 0 && <FieldError errors={mergedErrors} />}
		</Field>
	);
}

export default ImagePicker;
