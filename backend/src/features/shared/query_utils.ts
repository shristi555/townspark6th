import type { UserRole } from "@database/typebox_types/enums";
import type { Author } from "@database/typebox_types/user_model";
import type { PaginationMeta } from "@database/typebox_types/utility_types";
import { publicImageStorage } from "@/storage";
import type { AuthUser } from "@/auth/user_class";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
	return UUID_REGEX.test(value);
}

export function normalizePagination(page?: number, limit?: number): {
	page: number;
	limit: number;
	offset: number;
} {
	const safePage = Math.max(1, Math.floor(Number(page) || 1));
	const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));
	return {
		page: safePage,
		limit: safeLimit,
		offset: (safePage - 1) * safeLimit,
	};
}

export function buildPaginationMeta(
	totalItems: number,
	page: number,
	limit: number,
): PaginationMeta {
	const safeTotal = Math.max(0, Math.floor(totalItems));
	const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
	return {
		page,
		limit,
		totalItems: safeTotal,
		totalPages,
		hasPreviousPage: page > 1,
		hasNextPage: page < totalPages,
	};
}

export function toRequiredNumber(value: string | number): number {
	return typeof value === "number" ? value : Number(value);
}

export function toNullableNumber(value: string | number | null | undefined): number | null {
	if (value === null || value === undefined) return null;
	return typeof value === "number" ? value : Number(value);
}

export function toFixedCoord(value: number): string {
	return value.toFixed(6);
}

export function toFixedMeters(value: number): string {
	return value.toFixed(2);
}

export function normalizeFiles(files?: File | File[] | null): File[] {
	if (!files) return [];
	return Array.isArray(files) ? files : [files];
}

export function mapAuthor(
	u: {
		id: string;
		name: string;
		image: string | null;
		role: string;
	},
	profile?: { officialTitle: string | null } | null,
): Author {
	return {
		id: u.id,
		name: u.name,
		image: u.image ?? null,
		role: u.role as UserRole,
		officialTitle: profile?.officialTitle ?? null,
	};
}

export async function safeDeletePublicFiles(storageKeys: string[], user: AuthUser): Promise<void> {
	if (!storageKeys.length) return;
	try {
		await publicImageStorage.deleteAllFiles(storageKeys, user);
	} catch (error) {
		console.error("[StorageCleanup] Failed to delete public S3 keys:", storageKeys, error);
	}
}
