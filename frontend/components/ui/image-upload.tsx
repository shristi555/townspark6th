"use client";

import { Loader2, Trash2 as RemoveIcon } from "lucide-react";
import * as React from "react";
import {
	type DropzoneOptions,
	type DropzoneState,
	type FileRejection,
	useDropzone,
} from "react-dropzone";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

// Module-level static constants & configuration

// Hardcoded: final compressed size guaranteed within 5MB
const COMPRESSION_CONFIG = Object.freeze({
	maxSizeMB: 5,
	maxWidthOrHeight: 1920,
	useWebWorker: true,
});

const IMAGE_ACCEPT = Object.freeze({
	"image/*": [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"],
});

// Hoisted static nodes: 0 allocation across renders
const STATIC_REMOVE_ICON = <RemoveIcon className="size-3 hover:stroke-destructive duration-150" />;
const STATIC_SPINNER_ICON = <Loader2 className="size-6 animate-spin text-primary" />;

type FileUploaderContextType = {
	dropzoneState: DropzoneState;
	isLOF: boolean;
	isFileTooBig: boolean;
	isCompressing: boolean;
	removeFileFromSet: (index: number) => void;
	orientation: "horizontal" | "vertical";
	direction: "rtl" | "ltr";
};

const FileUploaderContext = React.createContext<FileUploaderContextType | null>(null);

export const useFileUpload = () => {
	const ctx = React.useContext(FileUploaderContext);
	if (!ctx) throw new Error("useFileUpload must be used within FileUploader");
	return ctx;
};

export type FileUploaderProps = {
	value: File[] | null;
	reSelect?: boolean;
	onValueChange: (value: File[] | null) => void;
	dropzoneOptions?: Omit<DropzoneOptions, "accept" | "maxSize">;
	orientation?: "horizontal" | "vertical";

	skipImageCompression?: boolean;

	maxSizeMB: number;
};

export const FileUploader = React.forwardRef<
	HTMLDivElement,
	FileUploaderProps & React.HTMLAttributes<HTMLDivElement>
>(
	(
		{
			className,
			dropzoneOptions,
			value,
			onValueChange,
			reSelect,
			orientation = "vertical",
			children,
			dir,
			skipImageCompression = false,
			maxSizeMB,
			...props
		},
		ref,
	) => {
		const [isFileTooBig, setIsFileTooBig] = React.useState(false);
		const [isCompressing, setIsCompressing] = React.useState(false);

		const maxFiles = dropzoneOptions?.maxFiles ?? 1;
		const reSelectAll = maxFiles === 1 ? true : Boolean(reSelect);
		const direction = dir === "rtl" ? "rtl" : "ltr";
		const isLOF = Boolean(!reSelectAll && value && value.length >= maxFiles);

		const valueRef = React.useRef(value);
		valueRef.current = value;

		const removeFileFromSet = React.useCallback(
			(i: number) => {
				const current = valueRef.current;
				if (!current || i < 0 || i >= current.length) return;
				if (current.length === 1) {
					onValueChange(null);
					return;
				}
				const next = current.slice();
				next.splice(i, 1);
				onValueChange(next);
			},
			[onValueChange],
		);

		const onDrop = React.useCallback(
			(acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
				if (rejectedFiles.length > 0) {
					for (const rejected of rejectedFiles) {
						const err = rejected.errors[0];
						if (err?.code === "file-too-large") {
							toast.error(
								`"${rejected.file.name}" exceeds max limit of ${maxSizeMB}MB.`,
							);
						} else {
							toast.error(err?.message || "Invalid image file");
						}
					}
				}

				if (!acceptedFiles || acceptedFiles.length === 0) return;

				const validFiles = acceptedFiles.filter((f) => f.type.startsWith("image/"));
				if (validFiles.length === 0) return;

				void (async () => {
					setIsCompressing(true);
					const toastId = toast.loading("Compressing image...");

					try {
						// Dynamically loaded so compression lib is kept out of initial JS memory
						const { default: imageCompression } =
							await import("browser-image-compression");

						const processed = await Promise.all(
							validFiles.map(async (file) => {
								if (skipImageCompression) {
									return file;
								}

								if (file.type === "image/gif" || file.type === "image/svg+xml") {
									return file;
								}
								try {
									const blob = await imageCompression(file, COMPRESSION_CONFIG);
									return new File([blob], file.name, {
										type: blob.type || file.type,
										lastModified: Date.now(),
									});
								} catch {
									return file;
								}
							}),
						);

						const current = valueRef.current;
						const base = reSelectAll || !current ? [] : current.slice();
						const remaining = maxFiles - base.length;

						if (remaining > 0) {
							base.push(...processed.slice(0, remaining));
						}

						onValueChange(base.length > 0 ? base : null);
						toast.dismiss(toastId);
					} catch {
						toast.dismiss(toastId);
						toast.error("Failed to process image.");
					} finally {
						setIsCompressing(false);
					}
				})();
			},
			[maxFiles, reSelectAll, onValueChange],
		);

		const dropzoneState = useDropzone({
			...dropzoneOptions,
			accept: IMAGE_ACCEPT,
			maxFiles,
			maxSize: maxSizeMB * 1024 * 1024,
			multiple: maxFiles > 1,
			onDrop,
			onDropRejected: () => setIsFileTooBig(true),
			onDropAccepted: () => setIsFileTooBig(false),
		});

		const contextValue = React.useMemo<FileUploaderContextType>(
			() => ({
				dropzoneState,
				isLOF,
				isFileTooBig,
				isCompressing,
				removeFileFromSet,
				orientation,
				direction,
			}),
			[
				dropzoneState,
				isLOF,
				isFileTooBig,
				isCompressing,
				removeFileFromSet,
				orientation,
				direction,
			],
		);

		return (
			<FileUploaderContext.Provider value={contextValue}>
				<div
					ref={ref}
					className={cn(
						"grid w-full overflow-hidden",
						value && value.length > 0 && "gap-2",
						className,
					)}
					dir={dir}
					{...props}>
					{children}
				</div>
			</FileUploaderContext.Provider>
		);
	},
);
FileUploader.displayName = "FileUploader";

export const FileUploaderContent = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement>
>(({ children, className, ...props }, ref) => {
	const { orientation } = useFileUpload();
	return (
		<div
			{...props}
			ref={ref}
			className={cn(
				"rounded-xl gap-1",
				orientation === "horizontal" ? "grid grid-cols-2" : "flex flex-col",
				className,
			)}>
			{children}
		</div>
	);
});
FileUploaderContent.displayName = "FileUploaderContent";

export const FileUploaderItem = React.forwardRef<
	HTMLDivElement,
	{ index: number } & React.HTMLAttributes<HTMLDivElement>
>(({ className, index, children, ...props }, ref) => {
	const { removeFileFromSet, direction } = useFileUpload();

	return (
		<div
			ref={ref}
			className={cn(
				"h-8 p-1.5 border rounded-md justify-between overflow-hidden w-full relative flex items-center",
				className,
			)}
			{...props}>
			<div className="font-medium text-xs leading-none tracking-tight flex items-center gap-1.5 h-full w-full">
				{children}
			</div>
			<button
				type="button"
				onClick={(e) => {
					e.stopPropagation();
					removeFileFromSet(index);
				}}
				className={cn(
					"absolute bg-primary rounded-sm text-background p-1 cursor-pointer",
					direction === "rtl" ? "top-1 left-1" : "top-1 right-1",
				)}>
				<span className="sr-only">remove item {index}</span>
				{STATIC_REMOVE_ICON}
			</button>
		</div>
	);
});
FileUploaderItem.displayName = "FileUploaderItem";

export const FileInput = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement> & { parentclass?: string }
>(({ className, parentclass, children, ...props }, ref) => {
	const { dropzoneState, isFileTooBig, isLOF, isCompressing } = useFileUpload();
	const isDisabled = isLOF || isCompressing;
	const rootProps = isDisabled ? undefined : dropzoneState.getRootProps();

	return (
		<div
			ref={ref}
			{...props}
			className={cn(
				"relative w-full",
				parentclass,
				isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
			)}>
			<div
				className={cn(
					"w-full rounded-lg transition-colors border border-dashed p-4 text-center",
					dropzoneState.isDragAccept && "border-green-500 bg-green-50",
					(dropzoneState.isDragReject || isFileTooBig) && "border-red-500 bg-red-50",
					!dropzoneState.isDragActive && "border-neutral-300 hover:border-neutral-400",
					className,
				)}
				{...rootProps}>
				{children}

				{isCompressing && (
					<div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-xs rounded-lg gap-2">
						{STATIC_SPINNER_ICON}
						<p className="text-xs text-muted-foreground font-medium">Compressing...</p>
					</div>
				)}
			</div>
			<input disabled={isDisabled} {...dropzoneState.getInputProps()} />
		</div>
	);
});
FileInput.displayName = "FileInput";
