"use client";

import dynamic from "next/dynamic";

export const DynamicLeafletCanvas = dynamic(() => import("./leaflet-canvas"), {
	ssr: false,
	loading: () => (
		<div className="h-[320px] w-full animate-pulse rounded-xl border border-border bg-card" />
	),
});
