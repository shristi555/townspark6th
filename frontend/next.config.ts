import path from "node:path";

import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
const monorepoRoot = path.join(process.cwd(), "..");

const nextConfig: NextConfig = {
	...(isProd
		? {
				output: "standalone",
				outputFileTracingRoot: monorepoRoot,
			}
		: {}),

	typescript: {
		ignoreBuildErrors: true,
	},

	experimental: {
		optimizePackageImports: ["lucide-react", "react-icons", "date-fns", "recharts"],
	},

	images: {
		dangerouslyAllowLocalIP: true,
		maximumDiskCacheSize: 250 * 1024 * 1024,
		remotePatterns: [
			{ protocol: "https", hostname: "lh3.googleusercontent.com" },
			{ protocol: "http", hostname: "localhost" },
			{ protocol: "https", hostname: "basemaps.cartocdn.com" },
			{ protocol: "https", hostname: "images.unsplash.com" },
		],
	},

	allowedDevOrigins: ["*"],
};

export default nextConfig;
