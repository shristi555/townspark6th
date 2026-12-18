import path from "node:path";

import { BadRequestError, InvalidImageError, UnauthorizedError } from "@error";
import sharp from "sharp";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { decryptText, encryptText } from "@/lib/encryption";

import { privateS3, publicS3 } from "./s3_config";

if (!process.env.MAX_FILE_SIZE_MB) {
	console.error(
		"MAX_FILE_SIZE_MB is missing from environment variables. This variable is required to enforce file size limits.",
	);
	process.exit(1);
}

const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB);
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;
const OUTPUT_EXT = ".webp" as const;

/**
 * Strongly-typed domain tags for unauthenticated uploads (signup avatar, public feedback, etc.)
 */
export const anonymousDomainTags = ["avatar", "feedback", "rating"] as const;
export type AnonymousDomainTag = (typeof anonymousDomainTags)[number];

export const isAnonymousDomainTag = (tag: string): tag is AnonymousDomainTag =>
	(anonymousDomainTags as readonly string[]).includes(tag);

export type UploadedImageMeta = {
	storageKey: string;
	fileUrl: string;
	byteLength: number;
	mimeType: "image/webp";
	originalFilename: string;
};

/**
 * Base generic storage service.
 * @template TSaveActor - Who initiates `saveFile` (`AppUser` for logged-in, `AnonymousDomainTag` for public/signup)
 */
export abstract class ImageStorageService<TSaveActor> {
	constructor(protected readonly s3: Bun.S3Client) {}

	/**
	 * Hook: Resolves the string tag to encrypt into the filename during upload.
	 */
	protected abstract resolveSaveOwnerTag(actor: TSaveActor): string;

	/**
	 * Hook: Verifies whether the logged-in user is permitted to delete the given storageKey.
	 */
	protected abstract authorizeDelete(storageKey: string, user: AuthUser): void;

	/**
	 * Validates, optimizes to WebP, and uploads a single image to S3, returning key & stored metadata.
	 */
	async saveFileWithMeta(
		file: File,
		actor: TSaveActor,
		dir?: string,
	): Promise<UploadedImageMeta> {
		this.validateFileConstraints(file);
		const ownerTag = this.resolveSaveOwnerTag(actor);
		const storageKey = this.buildStorageKey(ownerTag, dir);

		const byteLength = await this.optimizeAndWrite(storageKey, file);
		return {
			storageKey,
			fileUrl: `/media/public/${storageKey}`,
			byteLength,
			mimeType: "image/webp",
			originalFilename: file.name || path.posix.basename(storageKey),
		};
	}

	/**
	 * Validates and uploads multiple images concurrently, returning keys & stored metadata.
	 */
	async saveAllFilesWithMeta(
		files: File[],
		actor: TSaveActor,
		dir?: string,
	): Promise<UploadedImageMeta[]> {
		if (!files.length) return [];
		const ownerTag = this.resolveSaveOwnerTag(actor);
		for (const file of files) {
			this.validateFileConstraints(file);
		}

		return Promise.all(
			files.map(async (file) => {
				const storageKey = this.buildStorageKey(ownerTag, dir);
				const byteLength = await this.optimizeAndWrite(storageKey, file);
				return {
					storageKey,
					fileUrl: `/media/public/${storageKey}`,
					byteLength,
					mimeType: "image/webp",
					originalFilename: file.name || path.posix.basename(storageKey),
				};
			}),
		);
	}

	/**
	 * Validates, optimizes to WebP, and uploads a single image to S3.
	 */
	async saveFile(file: File, actor: TSaveActor, dir?: string): Promise<string> {
		const { storageKey } = await this.saveFileWithMeta(file, actor, dir);
		return storageKey;
	}

	/**
	 * Validates and uploads multiple images concurrently.
	 */
	async saveAllFiles(files: File[], actor: TSaveActor, dir?: string): Promise<string[]> {
		const results = await this.saveAllFilesWithMeta(files, actor, dir);
		return results.map((r) => r.storageKey);
	}

	/**
	 * Deletes a single file. Always requires a logged-in user.
	 */
	async deleteFile(storageKey: string, user: AppUser): Promise<void> {
		user.ensureLoggedIn();
		this.authorizeDelete(storageKey, user);
		await this.s3.delete(storageKey);
	}

	/**
	 * Deletes multiple files concurrently. Always requires a logged-in user.
	 */
	async deleteAllFiles(storageKeys: string[], user: AppUser): Promise<void> {
		if (!storageKeys.length) return;
		user.ensureLoggedIn();

		// Fail-fast: verify ownership of ALL keys before deleting any file from S3
		for (const key of storageKeys) {
			this.authorizeDelete(key, user);
		}

		await Promise.all(storageKeys.map((key) => this.s3.delete(key)));
	}

	// Shared Internal Helpers (DRY)

	protected validateFileConstraints(file: File): void {
		if (!file || file.size === 0) {
			throw BadRequestError("File is empty or missing.");
		}
		if (file.size > MAX_FILE_SIZE) {
			throw BadRequestError(`File exceeds maximum size limit of ${MAX_FILE_SIZE_MB}MB.`);
		}
	}

	protected buildStorageKey(ownerTag: string, dir?: string): string {
		const basename = `${encryptText(ownerTag)}${OUTPUT_EXT}`;
		return dir ? path.posix.join(dir, basename) : basename;
	}

	public extractOwnerTag(storageKey: string): string {
		const ext = path.posix.extname(storageKey);
		const filename = path.posix.basename(storageKey, ext);
		return decryptText(filename, "Invalid file ownership or corrupted file.");
	}

	protected verifyKeyMatchesTag(storageKey: string, expectedTag: string): void {
		const actualTag = this.extractOwnerTag(storageKey);
		if (actualTag !== expectedTag) {
			throw UnauthorizedError("You do not have permission to access or modify this file.");
		}
	}

	protected async optimizeAndWrite(storageKey: string, file: File): Promise<number> {
		const input = await file.bytes();

		try {
			const optimized = await sharp(input, { failOn: "error" })
				.rotate() // Auto-rotates from EXIF and strips metadata
				.resize({
					width: 1600,
					withoutEnlargement: true,
					fit: "inside",
					fastShrinkOnLoad: true,
				})
				.webp({
					quality: 80,
					effort: 4,
					smartSubsample: true,
				})
				.toBuffer();

			await this.s3.write(storageKey, optimized, {
				type: "image/webp",
			});

			return optimized.byteLength;
		} catch (error) {
			if (error instanceof Error) {
				throw InvalidImageError(file.type, {
					cause: error.message,
					operation: "optimizeAndWrite",
					meta: {
						storageKey,
						fileName: file.name,
						fileSize: file.size,
						fileType: file.type,
					},
				});
			}

			if (typeof error === "object" && error !== null && "message" in error) {
				throw InvalidImageError(file.type, {
					cause: (error as { message: string }).message,
					operation: "optimizeAndWrite",
					meta: {
						storageKey,
						fileName: file.name,
						fileSize: file.size,
						fileType: file.type,
					},
				});
			}

			throw error;
		}
	}

	async exists(storageKey: string): Promise<boolean> {
		return await this.s3.exists(storageKey);
	}
}

// CONCRETE STORAGE SERVICES

/**
 * Base class for storages where the uploader MUST be logged in.
 * Encrypts `user.id` into the key and enforces strict `ownerId === user.id` on delete.
 */
export abstract class LoggedInImageStorageService extends ImageStorageService<AppUser> {
	protected override resolveSaveOwnerTag(user: AppUser): string {
		user.ensureLoggedIn(); // Auto-promotes `AppUser` -> `AuthUser`
		return user.id;
	}

	protected override authorizeDelete(storageKey: string, user: AuthUser): void {
		if (user.isAdmin()) return;
		this.verifyKeyMatchesTag(storageKey, user.id);
	}
}

/**
 * Public Image Storage (Requires login to upload & own; stored in public bucket)
 */
export class PublicImageStorageService extends LoggedInImageStorageService {
	constructor() {
		super(publicS3);
	}
}

/**
 * Private / Vault Image Storage (Requires login; supports Presigned URLs)
 */
export class PrivateImageStorageService extends LoggedInImageStorageService {
	constructor() {
		super(privateS3);
	}

	/**
	 * Generates a temporary presigned URL after verifying the logged-in user owns the private file.
	 *
	 * @param storageKey - S3 key of the private image
	 * @param user - Logged-in user requesting access (`AppUser` or `AuthUser`)
	 * @param ttlSeconds - Time-to-live in seconds (defaults to 3600 = 1 hour)
	 */
	getPresignedUrl(storageKey: string, user: AppUser, ttlSeconds = 3600): string {
		user.ensureLoggedIn();
		this.verifyKeyMatchesTag(storageKey, user.id);

		return this.s3.presign(storageKey, {
			expiresIn: ttlSeconds,
			method: "GET",
		});
	}
}

/**
 * Anonymous Image Storage (Signup avatars, public UI ratings/feedback)
 * - Anyone can upload using a valid `AnonymousDomainTag` (e.g., `"avatar"`, `"feedback"`).
 * - Only a logged-in user can delete a key, provided the key decrypts to a valid domain tag.
 */
export class AnonymousImageStorageService extends ImageStorageService<AnonymousDomainTag> {
	constructor(s3Client: Bun.S3Client = publicS3) {
		super(s3Client);
	}

	protected override resolveSaveOwnerTag(tag: AnonymousDomainTag): string {
		if (!isAnonymousDomainTag(tag)) {
			throw BadRequestError(`Invalid anonymous storage domain tag`, {
				// oxlint-disable-next-line typescript/restrict-template-expressions
				cause: `Tag "${tag}" is not a valid anonymous domain tag.`,
				operation: "resolveSaveOwnerTag",
			});
		}
		return tag;
	}

	protected override authorizeDelete(
		storageKey: string,
		_user: AuthUser, // Guaranteed logged-in by `deleteFile` / `deleteAllFiles`
	): void {
		const extractedTag = this.extractOwnerTag(storageKey);
		if (!isAnonymousDomainTag(extractedTag)) {
			throw UnauthorizedError("Invalid or corrupted anonymous file key.");
		}
	}

	removeFile(storageKey: string): Promise<void> {
		return this.s3.delete(storageKey);
	}
}

// SINGLETON EXPORTS FOR CLEAN CONSUMPTION ACROSS ROUTES
export const publicImageStorage = new PublicImageStorageService();
export const privateImageStorage = new PrivateImageStorageService();
export const anonymousImageStorage = new AnonymousImageStorageService();
