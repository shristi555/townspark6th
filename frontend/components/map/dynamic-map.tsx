"use client";

import dynamic from "next/dynamic";

export const DynamicLeafletCanvas = dynamic(() => import("./leaflet-canvas"), {
	ssr: false,
	loading: () => (
		<div className="h-[320px] w-full animate-pulse rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container" />
	),
});
