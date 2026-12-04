import L from "leaflet";

import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";

// Fix missing marker icons in leaflet with Next.js
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
	iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
	iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
	shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export interface InteractiveMapSSRProps {
	value?: [number, number]; // [lng, lat]
	onChange?: (value: [number, number]) => void;
	disabled?: boolean;
}

const DEFAULT_CENTER: [number, number] = [28.3949, 84.124]; // Nepal approx center [lat, lng]

function LocationMarker({
	position,
	onChange,
	disabled,
}: {
	position: [number, number] | null;
	onChange?: (pos: [number, number]) => void;
	disabled?: boolean;
}) {
	useMapEvents({
		click(e) {
			if (!disabled && onChange) {
				// Leaflet gives us lat, lng. We return [lng, lat] for geometry
				onChange([e.latlng.lng, e.latlng.lat]);
			}
		},
	});

	return position === null ? null : (
		<Marker
			position={position}
			draggable={!disabled}
			eventHandlers={{
				dragend: (e) => {
					if (!disabled && onChange) {
						const marker = e.target as L.Marker;
						const pos = marker.getLatLng();
						onChange([pos.lng, pos.lat]);
					}
				},
			}}
		/>
	);
}

export default function InteractiveMapSSR({ value, onChange, disabled }: InteractiveMapSSRProps) {
	// value is [lng, lat], we need [lat, lng] for leaflet
	const initialPosition: [number, number] | null = value ? [value[1], value[0]] : null;
	const center = initialPosition || DEFAULT_CENTER;

	return (
		<div className="w-full h-[300px] rounded-md overflow-hidden border border-border z-0">
			<MapContainer
				center={center}
				zoom={6}
				className="w-full h-full"
				scrollWheelZoom={false}>
				<TileLayer
					attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
					url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
				/>
				<LocationMarker
					position={initialPosition}
					onChange={onChange}
					disabled={disabled}
				/>
			</MapContainer>
		</div>
	);
}
