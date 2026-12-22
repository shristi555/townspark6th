import { API_URL, CDN_URL } from "@/lib/const";

const DEFAULT_PLACEHOLDER = "/placeholder.svg";

const ABSOLUTE_RE = /^(?:https?:|data:|blob:)/;
const LEADING_SLASH_RE = /^\/+/;
const TRAILING_SLASH_RE = /\/+$/;
const PUBLIC_PREFIX_RE = /^public\//;
const VAULT_PREFIX_RE = /^vault\//;

const apiBase = API_URL.replace(TRAILING_SLASH_RE, "");
const PUBLIC_BASE = CDN_URL ? CDN_URL.replace(TRAILING_SLASH_RE, "") : `${apiBase}/media/public`;
const VAULT_BASE = `${apiBase}/media/vault`;

const prefetched = new Set<string>();

function createResolver(base: string, prefixRe: RegExp) {
	const getUrl = (key?: string | null, fallback = DEFAULT_PLACEHOLDER): string => {
		if (!key) return fallback;
		const trimmed = key.trim();
		if (!trimmed) return fallback;
		if (ABSOLUTE_RE.test(trimmed)) return trimmed;

		const path = trimmed.replace(LEADING_SLASH_RE, "").replace(prefixRe, "");
		return `${base}/${path}`;
	};

	const getUrls = (
		keys?: readonly (string | null | undefined)[] | null,
		fallback = DEFAULT_PLACEHOLDER,
	): string[] => {
		const len = keys?.length ?? 0;
		if (!len) return [];

		const result = Array.from<string>({ length: len });
		for (let i = 0; i < len; i++) {
			result[i] = getUrl(keys![i], fallback);
		}
		return result;
	};

	return [getUrl, getUrls] as const;
}

export const [getImageUrl, getImageUrls] = createResolver(PUBLIC_BASE, PUBLIC_PREFIX_RE);
export const [getVaultUrl, getVaultUrls] = createResolver(VAULT_BASE, VAULT_PREFIX_RE);

export function prefetchImageUrl(key?: string | null): void {
	if (typeof window === "undefined") return;

	const url = getImageUrl(key, "");
	if (!url || prefetched.has(url)) return;

	prefetched.add(url);
	new window.Image().src = url;
}
