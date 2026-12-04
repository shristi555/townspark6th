import { BadRequestError } from "@error";
import crypto from "crypto";

const IV_LENGTH = 12; // 96-bit NIST standard GCM IV
const AUTH_TAG_LENGTH = 16; // 128-bit GCM authentication tag
const NONCE_LENGTH = 16; // 128-bit inner salt to guarantee zero collisions
const MIN_HEX_LENGTH = (IV_LENGTH + AUTH_TAG_LENGTH + NONCE_LENGTH + 1) * 2; // 90 hex chars

if (!process.env.ENCRYPTION_SECRET_KEY) {
  console.error(
    "ENCRYPTION_SECRET_KEY is missing from environment variables. This key is required for secure encryption and decryption.",
  );
  process.exit(1);
}

// Use HKDF (or SHA-256 with domain separation) to derive a dedicated 32-byte key for S3 tokens
const CIPHER_KEY = crypto
  .createHash("sha256")
  .update(`mediguard-cipher-ownership-v1:${process.env.ENCRYPTION_SECRET_KEY}`)
  .digest();

/**
 * Encrypts `mainText` (e.g. userId) into a URL/S3-safe hexadecimal token.
 *
 * Packet Layout: [12B IV][16B AuthTag][Ciphertext of (16B Random Nonce + UTF8 Plaintext)]
 *
 * - 12B IV + 16B inner CSPRNG nonce = 224 bits of randomness per call (zero collision even in the same nanosecond).
 * - Optional `aad` (Associated Authenticated Data) binds the token to a specific context (like S3 folder) if desired.
 */
export function encryptText(mainText: string, aad?: string): string {
  if (!mainText) {
    throw BadRequestError("encryptText: mainText cannot be empty.");
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const innerNonce = crypto.randomBytes(NONCE_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", CIPHER_KEY, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  if (aad) {
    cipher.setAAD(Buffer.from(aad, "utf8"));
  }

  const payload = Buffer.concat([innerNonce, Buffer.from(mainText, "utf8")]);
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("hex");
}

/**
 * Decrypts a hex string created by `encryptText` and returns the original `mainText`.
 * Strictly validates hex format, minimum byte length, and GCM authentication tag.
 */
export function decryptText(
  encryptedHex: string,
  errorMessage = "Invalid or corrupted encrypted token.",
  aad?: string,
): string {
  // Validate length, even-byte alignment, and strict hex characters
  if (
    !encryptedHex ||
    encryptedHex.length < MIN_HEX_LENGTH ||
    encryptedHex.length % 2 !== 0 ||
    !/^[0-9a-fA-F]+$/.test(encryptedHex)
  ) {
    throw BadRequestError(errorMessage);
  }

  try {
    const totalBuffer = Buffer.from(encryptedHex, "hex");
    const iv = totalBuffer.subarray(0, IV_LENGTH);
    const authTag = totalBuffer.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const encryptedPayload = totalBuffer.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const decipher = crypto.createDecipheriv("aes-256-gcm", CIPHER_KEY, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(authTag);

    if (aad) {
      decipher.setAAD(Buffer.from(aad, "utf8"));
    }

    const decryptedPayload = Buffer.concat([decipher.update(encryptedPayload), decipher.final()]);

    // Strip the 16-byte inner random nonce to recover the exact userId
    return decryptedPayload.subarray(NONCE_LENGTH).toString("utf8");
  } catch {
    throw BadRequestError(errorMessage);
  }
}
