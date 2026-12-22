"use client";

import * as React from "react";

import { IMAGE_CONFIG } from "./config";

const THUMBNAIL_MIN_BYTES = 100 * 1024;
const THUMBNAIL_QUALITY = 0.75;

const fileKeyMap = new WeakMap<File, string>();
let nextFileKey = 0;

/**
 * Returns a stable React key for a `File` instance without relying on array indices.
 */
export function getFileKey(file: File): string {
	let key = fileKeyMap.get(file);
	if (!key) {
		key = `local-file-${++nextFileKey}`;
		fileKeyMap.set(file, key);
	}
	return key;
}

/**
 * Generates a lightweight 192px thumbnail object URL (~144 KB decoded RGBA instead of
 * ~14.7 MB for a 1920px image). Animated GIFs and small files (<100 KB) reuse the
 * original File directly.
 */
async function createThumbnailUrl(file: File): Promise<string> {
	if (
		file.type === "image/gif" ||
		file.size < THUMBNAIL_MIN_BYTES ||
		typeof createImageBitmap !== "function" ||
		typeof OffscreenCanvas === "undefined"
	) {
		return URL.createObjectURL(file);
	}

	let bitmap: ImageBitmap | null = null;
	try {
		bitmap = await createImageBitmap(file);
		const longest = Math.max(bitmap.width, bitmap.height);
		if (longest <= IMAGE_CONFIG.thumbnailMaxDimension) {
			return URL.createObjectURL(file);
		}

		const scale = IMAGE_CONFIG.thumbnailMaxDimension / longest;
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));

		const canvas = new OffscreenCanvas(width, height);
		const ctx = canvas.getContext("2d");
		if (!ctx) {
			return URL.createObjectURL(file);
		}

		ctx.drawImage(bitmap, 0, 0, width, height);
		const thumbBlob = await canvas.convertToBlob({
			type: "image/jpeg",
			quality: THUMBNAIL_QUALITY,
		});
		return URL.createObjectURL(thumbBlob);
	} catch {
		return URL.createObjectURL(file);
	} finally {
		bitmap?.close();
	}
}

/**
 * Leak-free, thumbnail-optimized object URL manager keyed by `File` instance.
 * Eliminates index-desync frames and reduces preview bitmap RAM by ~100x.
 */
export function useFilePreviews(files: readonly File[]): ReadonlyMap<File, string> {
	const urlMapRef = React.useRef<Map<File, string>>(new Map());
	const [urlMap, setUrlMap] = React.useState<ReadonlyMap<File, string>>(() => new Map());

	React.useEffect(() => {
		let cancelled = false;
		const map = urlMapRef.current;
		const active = new Set(files);
		let mutated = false;

		for (const [file, url] of map) {
			if (!active.has(file)) {
				URL.revokeObjectURL(url);
				map.delete(file);
				mutated = true;
			}
		}

		if (mutated) {
			setUrlMap(new Map(map));
		}

		const missing = files.filter((file) => !map.has(file));
		if (missing.length === 0) return;

		async function generateThumbnails(): Promise<void> {
			for (const file of missing) {
				if (cancelled) return;
				const url = await createThumbnailUrl(file);
				if (cancelled || !active.has(file)) {
					URL.revokeObjectURL(url);
					continue;
				}
				map.set(file, url);
				setUrlMap(new Map(map));
			}
		}

		void generateThumbnails();

		return () => {
			cancelled = true;
		};
	}, [files]);

	React.useEffect(() => {
		const map = urlMapRef.current;
		return () => {
			for (const url of map.values()) {
				URL.revokeObjectURL(url);
			}
			map.clear();
		};
	}, []);

	return urlMap;
}
