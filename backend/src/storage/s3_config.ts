// src/lib/s3.ts
import { S3Client, type S3Options } from "bun";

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
      console.error(
        "Run `./setup-garage.sh` to provision local S3 credentials and populate `.env`.\n",
      );
      process.exit(1);
    }
  }
})();

const baseConfig: S3Options = {
  endpoint: process.env.S3_ENDPOINT!,
  region: process.env.S3_REGION ?? "garage",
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
