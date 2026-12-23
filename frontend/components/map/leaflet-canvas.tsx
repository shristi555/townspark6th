"use client";

import L from "leaflet";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export interface LeafletCanvasProps {
	latLng: LatLong;
	/** Optional radius in meters. Undefined hides the circle completely. */
	circleSize?: number;
	zoom?: number;
	onSelect?: (latLng: LatLong) => void;
	className?: string;
}

const PIN_ICON = L.divIcon({
	className: "",
	iconSize: [36, 36],
	iconAnchor: [18, 18],
	html: `<div style="width:36px;height:36px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">
		<div style="width:10px;height:10px;border-radius:9999px;background:#ffffff;"></div>
	</div>`,
});

export default function LeafletCanvas({
	latLng,
	circleSize,
	zoom = 15,
	onSelect,
	className = "h-[320px] w-full",
}: LeafletCanvasProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const markerRef = useRef<L.Marker | null>(null);
	const circleRef = useRef<L.Circle | null>(null);
	const onSelectRef = useRef(onSelect);

	onSelectRef.current = onSelect;

	// Initialize map once
	useEffect(() => {
		const container = containerRef.current;
		if (!container || mapRef.current) return;

		const map = L.map(container, {
			center: latLng,
			zoom,
			zoomControl: true,
		});
		L.tileLayer(
			`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${process.env.NEXT_PUBLIC_CARTO_API_KEY}`,
			{
				attribution: "© OpenStreetMap © Townspark",
				maxZoom: 19,
				subdomains: "abcd",
			},
		).addTo(map);

		const marker = L.marker(latLng, {
			icon: PIN_ICON,
			draggable: Boolean(onSelectRef.current),
		}).addTo(map);

		marker.on("dragend", () => {
			const pos = marker.getLatLng();
			onSelectRef.current?.([pos.lat, pos.lng]);
		});

		map.on("click", (e: L.LeafletMouseEvent) => {
			onSelectRef.current?.([e.latlng.lat, e.latlng.lng]);
		});

		mapRef.current = map;
		markerRef.current = marker;

		return () => {
			map.remove();
			mapRef.current = null;
			markerRef.current = null;
			circleRef.current = null;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Sync pin position + smooth pan/zoom when latLng prop changes
	useEffect(() => {
		const map = mapRef.current;
		const marker = markerRef.current;
		if (!map || !marker) return;

		const current = marker.getLatLng();
		const moved =
			Math.abs(current.lat - latLng[0]) > 1e-6 || Math.abs(current.lng - latLng[1]) > 1e-6;

		marker.setLatLng(latLng);
		if (moved) {
			map.flyTo(latLng, Math.max(map.getZoom(), zoom), { duration: 0.6 });
		}
	}, [latLng, zoom]);

	// Sync optional radius circle
	useEffect(() => {
		const map = mapRef.current;
		if (!map) return;

		if (circleSize === undefined || circleSize <= 0) {
			circleRef.current?.remove();
			circleRef.current = null;
			return;
		}

		if (!circleRef.current) {
			circleRef.current = L.circle(latLng, {
				radius: circleSize,
				color: "#2563eb",
				weight: 2,
				dashArray: "6 6",
				fillColor: "#3b82f6",
				fillOpacity: 0.14,
				interactive: false,
			}).addTo(map);
		} else {
			circleRef.current.setLatLng(latLng);
			circleRef.current.setRadius(circleSize);
		}
	}, [latLng, circleSize]);

	return (
		<div
			ref={containerRef}
			className={`relative z-0 overflow-hidden rounded-xl border border-light-outline dark:border-dark-outline ${className}`}
		/>
	);
}
