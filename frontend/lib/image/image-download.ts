import { getImageUrl } from "./get-image-url";

const MIME_TO_EXT: Record<string, string> = {
	"image/jpeg": ".jpg",
	"image/png": ".png",
	"image/webp": ".webp",
	"image/avif": ".avif",
	"image/gif": ".gif",
	"image/svg+xml": ".svg",
};

function normalizeMime(raw: string): string {
	const semi = raw.indexOf(";");
	const base = (semi === -1 ? raw : raw.slice(0, semi)).trim().toLowerCase();

	if (base === "image/jpg" || base === "image/pjpeg") return "image/jpeg";
	return base.startsWith("image/") ? base : "image/jpeg";
}

function extractFilename(url: string, mime: string): string {
	const qIdx = url.indexOf("?");
	const hIdx = url.indexOf("#");
	let end = url.length;
	if (qIdx !== -1 && qIdx < end) end = qIdx;
	if (hIdx !== -1 && hIdx < end) end = hIdx;

	const slashIdx = url.lastIndexOf("/", end - 1);
	const rawName = url.slice(slashIdx + 1, end);

	let name = "image";
	if (rawName) {
		try {
			name = decodeURIComponent(rawName);
		} catch {
			name = rawName;
		}
	}

	const dotIdx = name.lastIndexOf(".");
	return dotIdx > 0 && dotIdx < name.length - 1 ? name : `${name}${MIME_TO_EXT[mime] ?? ".jpg"}`;
}

/**

* Converts a relative or remote URL into a native File instance.
* Completely cache-free: Blobs are converted directly to Files and
* freed for GC immediately.
*
 * Fetches a relative or remote image URL and wraps the native Blob directly
 * into a File instance without intermediate ArrayBuffer copies or retained caches.
 */
export async function urlToFile(url: string, signal?: AbortSignal): Promise<File> {
	signal?.throwIfAborted();

	const fullUrl = typeof url === "string" ? getImageUrl(url, "") : "";
	if (!fullUrl) {
		throw new Error("Invalid image URL provided");
	}

	const response = await fetch(fullUrl, {
		credentials: "omit",
		mode: "cors",
		cache: "no-store",
		signal,
	});

	if (!response.ok) {
		void response.body?.cancel();
		throw new Error(`Failed to fetch image (${response.status})`);
	}

	const blob = await response.blob();
	const mime = normalizeMime(blob.type);

	return new File([blob], extractFilename(fullUrl, mime), {
		type: mime,
		lastModified: Date.now(),
	});
}
