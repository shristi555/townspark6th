export interface LocationValue {
	latLng: LatLong;
	placeName: string;
}

export interface PlaceSuggestion {
	id: string;
	label: string;
	latLng: LatLong;
}

interface PhotonFeature {
	geometry: {
		coordinates: [number, number]; // GeoJSON is [lng, lat]
	};
	properties: {
		osm_id?: number;
		name?: string;
		street?: string;
		locality?: string;
		district?: string;
		city?: string;
		county?: string;
		state?: string;
		country?: string;
	};
}

export interface PhotonResponse {
	features: PhotonFeature[];
}

export function formatPhotonLabel(p: PhotonFeature["properties"]): string {
	const parts = [
		p.name,
		p.street,
		p.locality,
		p.city ?? p.county ?? p.district,
		p.state,
		p.country,
	].filter((part): part is string => Boolean(part?.trim()));

	// Deduplicate adjacent/repeated segments (common in OSM Nepal data)
	return [...new Set(parts)].join(", ");
}

export async function searchPlaces(
	query: string,
	biasLatLng?: LatLong,
	signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
	const trimmed = query.trim();
	if (trimmed.length < 2) return [];

	const params = new URLSearchParams({
		q: trimmed,
		limit: "5",
		lang: "en",
	});

	if (biasLatLng) {
		params.set("lat", String(biasLatLng[0]));
		params.set("lon", String(biasLatLng[1]));
	}

	const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
		signal,
	});
	if (!res.ok) return [];

	const data = (await res.json()) as PhotonResponse;

	return data.features.map((f, index) => {
		const [lng, lat] = f.geometry.coordinates;
		return {
			id: `${f.properties.osm_id ?? index}-${lat}-${lng}`,
			label: formatPhotonLabel(f.properties) || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
			latLng: [lat, lng],
		};
	});
}

export async function reverseGeocode([lat, lng]: LatLong, signal?: AbortSignal): Promise<string> {
	const params = new URLSearchParams({
		lat: String(lat),
		lon: String(lng),
		lang: "en",
	});

	try {
		const res = await fetch(`https://photon.komoot.io/reverse?${params.toString()}`, {
			signal,
		});
		if (!res.ok) return formatCoordinates([lat, lng]);

		const data = (await res.json()) as PhotonResponse;
		const first = data.features[0];
		return first ? formatPhotonLabel(first.properties) : formatCoordinates([lat, lng]);
	} catch {
		return formatCoordinates([lat, lng]);
	}
}

export function formatCoordinates([lat, lng]: LatLong): string {
	const latDir = lat >= 0 ? "N" : "S";
	const lngDir = lng >= 0 ? "E" : "W";
	return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

/**
 * Returns the encoded final src for the map view,
 * It is for the  standard view and not the leaflet,
 *
 * ### Usage
 * - attach your Carto api key, in NEXT_PUBLIC_CARTO_API_KEY
 *
 *
 * @param zoom the amount of zoom needed
 * @param x the x coordinate
 * @param y the y coordinate
 */
export function getMapViewSoruce(zoom: number, x: number, y: number) {
	const API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY;
	return `https://basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${x}/${y}.png?key=${API_KEY}`;
}
