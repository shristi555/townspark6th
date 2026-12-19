// src/lib/s3.ts
import { type S3Options, S3Client } from "bun";

(() => {
  const checks: [key: string, effect: string, fatal?: boolean, enabled?: boolean][] = [
    ["S3_ENDPOINT", "S3 client has no target endpoint URL", true],
    ["S3_SECRET_KEY_ID", "S3 authentication will fail without Key ID", true],
    ["S3_SECRET_ACCESS_KEY", "S3 authentication will fail without Secret Key", true],
    ["S3_PUBLIC_BUCKET_NAME", "Public bucket operations will fail", true],
    ["S3_PRIVATE_BUCKET_NAME", "Private vault operations will fail", true],
  ];

  const missing: Record<string, { Severity: "FATAL" | "WARN"; SideEffect: string }> = {};
  let shouldCrash = false;

  if (process.env.SKIP_S3_CHECK === "true") {
    return;
  }

  for (const [key, effect, fatal = true, enabled = true] of checks) {
    if (enabled && !process.env[key]?.trim()) {
      missing[key] = {
        Severity: fatal ? "FATAL" : "WARN",
        SideEffect: effect,
      };
      if (fatal) shouldCrash = true;
    }
  }

  if (Object.keys(missing).length > 0) {
    console.error("\n❌ Missing S3 Environment Configuration:");
    console.table(missing);

    if (shouldCrash) {
      console.error("please provide s3 credentials and `.env`.");
      process.exit(1);
    }
  }
})();

const baseConfig: S3Options = {
  endpoint: process.env.S3_ENDPOINT!,
  region: process.env.S3_REGION ?? "auto",
  accessKeyId: process.env.S3_SECRET_KEY_ID!, // Matches your bash script's S3_SECRET_KEY_ID
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
};

export const publicS3 = new S3Client({
  ...baseConfig,
  bucket: process.env.S3_PUBLIC_BUCKET_NAME!, // Matches S3_PUBLIC_BUCKET_NAME
});

export const privateS3 = new S3Client({
  ...baseConfig,
  bucket: process.env.S3_PRIVATE_BUCKET_NAME!, // Matches S3_PRIVATE_BUCKET_NAME
});
