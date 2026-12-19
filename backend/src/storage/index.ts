import { privateS3, publicS3 } from "./s3_config";

interface S3BenchmarkStats {
  Bucket: string;
  "List (Ping)": string;
  Write: string;
  Read: string;
  Delete: string;
  Total: string;
  Status: "PASS" | "FAIL";
}

export async function benchmarkBucket(
  storage: Bun.S3Client,
  bucketLabel: string,
): Promise<S3BenchmarkStats> {
  const stats: S3BenchmarkStats = {
    Bucket: bucketLabel,
    "List (Ping)": "ERR",
    Write: "ERR",
    Read: "ERR",
    Delete: "ERR",
    Total: "ERR",
    Status: "FAIL",
  };

  const overallStart = performance.now();
  const testKey = `__healthcheck_${Date.now()}.txt`;
  const testPayload = "ok";
  let writeSuccessful = false;

  try {
    let t0 = performance.now();
    await storage.list();
    stats["List (Ping)"] = `${(performance.now() - t0).toFixed(2)} ms`;

    t0 = performance.now();
    await storage.write(testKey, testPayload);
    stats.Write = `${(performance.now() - t0).toFixed(2)} ms`;
    writeSuccessful = true;

    t0 = performance.now();
    const content = await storage.file(testKey).text();
    if (content !== testPayload) {
      throw new Error("Integrity check failed: payload mismatch.");
    }
    stats.Read = `${(performance.now() - t0).toFixed(2)} ms`;

    stats.Status = "PASS";
  } catch (error) {
    console.error(`[S3 Benchmark Error - ${bucketLabel}]:`, error);
  } finally {
    if (writeSuccessful) {
      try {
        const t0 = performance.now();
        await storage.delete(testKey);
        stats.Delete = `${(performance.now() - t0).toFixed(2)} ms`;
      } catch (error) {
        stats.Delete = "FAILED";
        console.error(`[S3 Cleanup Error - ${bucketLabel}]:`, error);
      }
    } else {
      stats.Delete = "SKIPPED";
    }

    stats.Total = `${(performance.now() - overallStart).toFixed(2)} ms`;
  }

  return stats;
}

export async function validateS3Connection(): Promise<void> {
  // Run both bucket benchmarks concurrently to avoid doubling the healthcheck wait time
  const [publicStats, vaultStats] = await Promise.all([
    benchmarkBucket(publicS3, `public (${process.env.S3_PUBLIC_BUCKET_NAME})`),
    benchmarkBucket(privateS3, `vault (${process.env.S3_PRIVATE_BUCKET_NAME})`),
  ]);

  console.log("\nS3 Storage Health & Performance Benchmark:");
  console.table([publicStats, vaultStats]);

  if (publicStats.Status === "FAIL" || vaultStats.Status === "FAIL") {
    throw new Error("One or more S3 storage targets failed health validation.");
  }
}

export * from "./storage_service";
