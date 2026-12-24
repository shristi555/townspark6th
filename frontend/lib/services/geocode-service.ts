import "server-only";
import { cache } from "react";

import {
	formatCoordinates,
	formatPhotonLabel,
	type PhotonResponse,
} from "@/components/map/geocode";

const REVERSE_GEOCODE_REVALIDATE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const REVERSE_GEOCODE_TIMEOUT_MS = 3000;

/**
 * Server-side reverse geocode using Next.js Data Cache + React `cache()`.
 * Never ships any client JS; falls back cleanly to formatted coordinates on error/timeout.
 */
export const fetchPlaceName = cache(async (latLng: LatLong): Promise<string> => {
	const [lat, lng] = latLng;
	const params = new URLSearchParams({
		lat: lat.toFixed(4),
		lon: lng.toFixed(4),
		lang: "en",
	});

	try {
		const res = await fetch(`https://photon.komoot.io/reverse?${params.toString()}`, {
			next: { revalidate: REVERSE_GEOCODE_REVALIDATE_SECONDS },
			signal: AbortSignal.timeout(REVERSE_GEOCODE_TIMEOUT_MS),
		});

		if (!res.ok) {
			return formatCoordinates(latLng);
		}

		const data = (await res.json()) as PhotonResponse;
		const first = data.features[0];
		const label = first ? formatPhotonLabel(first.properties) : "";
		return label || formatCoordinates(latLng);
	} catch {
		return formatCoordinates(latLng);
	}
});
