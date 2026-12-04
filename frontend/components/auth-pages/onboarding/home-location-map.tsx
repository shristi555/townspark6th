"use client";

import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { useEffect, useState } from "react";
import L from "leaflet";

// Leaflet default icon fix
import "leaflet/dist/leaflet.css";

const defaultIcon = L.icon({
	iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
	shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
	iconSize: [25, 41],
	iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

interface MapEventsProps {
	onSelect: (lat: number, lng: number) => void;
}

function MapEvents({ onSelect }: MapEventsProps) {
	useMapEvents({
		click(e) {
			onSelect(e.latlng.lat, e.latlng.lng);
		},
	});
	return null;
}

export default function HomeLocationMap({
	onLocationSelect,
	onLocationNameUpdate,
	value,
}: {
	onLocationSelect: (lat: number, lng: number) => void;
	onLocationNameUpdate?: (name: string) => void;
	value?: { lat: number; lng: number } | null;
}) {
	const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
		value || null,
	);

	useEffect(() => {
		if (value) {
			setPosition(value);
		}
	}, [value]);

	const handleMapClick = (lat: number, lng: number) => {
		setPosition({ lat, lng });
		onLocationSelect(lat, lng);
		if (onLocationNameUpdate) {
			// Mock reverse-geocode name based on coordinates
			onLocationNameUpdate(`Selected Area (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`);
		}
	};

	return (
		<div className="h-80 w-full rounded-2xl overflow-hidden border border-border select-none z-0">
			<MapContainer
				center={position ? [position.lat, position.lng] : [27.7172, 85.324]}
				zoom={12}
				className="h-full w-full"
			>
				<TileLayer
					attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
					url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
				/>
				<MapEvents onSelect={handleMapClick} />
				{position && <Marker position={[position.lat, position.lng]} />}
			</MapContainer>
		</div>
	);
}
