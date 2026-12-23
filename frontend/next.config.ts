import path from "node:path";

import type { NextConfig } from "next";

const monorepoRoot = path.join(process.cwd(), "..");

const nextConfig: NextConfig = {
	output: "standalone",
	outputFileTracingRoot: monorepoRoot,
	turbopack: {
		root: monorepoRoot,
	},

	typescript: {
		ignoreBuildErrors: true,
	},

	experimental: {
		optimizePackageImports: ["lucide-react", "react-icons", "date-fns", "recharts"],
		// memoryBasedWorkersCount: true,
		// turbopackMemoryLimit: 2048,
		// webpackMemoryOptimizations: true,
	},

	// webpack: (config, { dev }) => {
	// 	if (dev) {
	// 		// oxlint-disable-next-line typescript/no-unsafe-member-access
	// 		config.devtool = false; // Disable source maps in development for faster builds
	// 	}
	// 	// oxlint-disable-next-line typescript/no-unsafe-return
	// 	return config;
	// },

	images: {
		dangerouslyAllowLocalIP: true,
		// 250 MB disk cache for optimized images (100 was literally 100 bytes, causing severe cache thrashing)
		maximumDiskCacheSize: 250 * 1024 * 1024,

		remotePatterns: [
			{
				protocol: "https",
				hostname: "lh3.googleusercontent.com",
			},

			// Local development fallback
			{
				protocol: "http",
				hostname: "localhost",
			},
			{
				protocol: "https",
				hostname: "basemaps.cartocdn.com",
			},
		],
	},

	allowedDevOrigins: ["*"],
};

export default nextConfig;
