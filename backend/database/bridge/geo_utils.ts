export type GeoJsonPosition = [number, number];

export type GeoJsonMultiPolygon = {
	type: "MultiPolygon";
	coordinates: GeoJsonPosition[][][];
};

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(deg: number): number {
	return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance in meters between two WGS84 coordinates using Haversine.
 */
export function haversineDistanceMeters(
	lat1: number,
	lng1: number,
	lat2: number,
	lng2: number,
): number {
	const dLat = toRadians(lat2 - lat1);
	const dLng = toRadians(lng2 - lng1);
	const radLat1 = toRadians(lat1);
	const radLat2 = toRadians(lat2);

	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
	return EARTH_RADIUS_METERS * c;
}

/**
 * Computes conservative latitude/longitude deltas for a bounding-box prefilter around (lat, radiusMeters).
 */
export function boundingBoxDelta(
	lat: number,
	radiusMeters: number,
): { dLat: number; dLng: number } {
	const dLat = (radiusMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
	const cosLat = Math.max(0.01, Math.cos(toRadians(lat)));
	const dLng = dLat / cosLat;
	return { dLat, dLng };
}

/**
 * Ray-casting check for whether [lng, lat] lies inside a single linear ring.
 */
function pointInRing(lng: number, lat: number, ring: GeoJsonPosition[]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const pi = ring[i];
		const pj = ring[j];
		if (!pi || !pj) continue;

		const xi = pi[0];
		const yi = pi[1];
		const xj = pj[0];
		const yj = pj[1];

		// Boundary check (point directly on horizontal segment or vertex)
		if (xi === lng && yi === lat) return true;

		const intersects =
			yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
		if (intersects) inside = !inside;
	}
	return inside;
}

/**
 * Checks whether [lng, lat] falls inside a GeoJSON MultiPolygon (respecting polygon holes).
 */
export function pointInMultiPolygon(
	lng: number,
	lat: number,
	multiPolygon: GeoJsonMultiPolygon,
): boolean {
	for (const polygon of multiPolygon.coordinates) {
		const outerRing = polygon[0];
		if (!outerRing || !pointInRing(lng, lat, outerRing)) {
			continue;
		}
		let inHole = false;
		for (let h = 1; h < polygon.length; h++) {
			const hole = polygon[h];
			if (hole && pointInRing(lng, lat, hole)) {
				inHole = true;
				break;
			}
		}
		if (!inHole) return true;
	}
	return false;
}

/**
 * Serializes a GeoJSON MultiPolygon to PostGIS EWKT (SRID=4326;MULTIPOLYGON(...)).
 */
export function multiPolygonToEwkt(poly: GeoJsonMultiPolygon, srid = 4326): string {
	const polygonsStr = poly.coordinates
		.map((polygon) => {
			const ringsStr = polygon
				.map((ring) => {
					const pts = ring.map(([lng, lat]) => `${lng} ${lat}`).join(", ");
					return `(${pts})`;
				})
				.join(", ");
			return `(${ringsStr})`;
		})
		.join(", ");
	return `SRID=${srid};MULTIPOLYGON(${polygonsStr})`;
}

/**
 * Parses a PostGIS MultiPolygon value returned from Postgres (hex EWKB, EWKT/WKT, or GeoJSON string/object).
 */
export function parsePostgisMultiPolygon(raw: unknown): GeoJsonMultiPolygon {
	if (typeof raw === "object" && raw !== null && "type" in raw && "coordinates" in raw) {
		return raw as GeoJsonMultiPolygon;
	}
	if (typeof raw !== "string") {
		throw new Error(`Unsupported MultiPolygon value from DB: ${typeof raw}`);
	}
	const trimmed = raw.trim();
	if (trimmed.startsWith("{")) {
		return JSON.parse(trimmed) as GeoJsonMultiPolygon;
	}
	if (/^(SRID=\d+;)?MULTIPOLYGON/i.test(trimmed)) {
		return parseWktMultiPolygon(trimmed);
	}
	return parseEwkbHexMultiPolygon(trimmed);
}

function parseWktMultiPolygon(wkt: string): GeoJsonMultiPolygon {
	const body = wkt
		.replace(/^SRID=\d+;/i, "")
		.replace(/^MULTIPOLYGON\s*/i, "")
		.trim();
	// Strip outer (...)
	const inner = body.slice(1, -1).trim();
	const polygons: GeoJsonPosition[][][] = [];

	let depth = 0;
	let start = -1;
	for (let i = 0; i < inner.length; i++) {
		const ch = inner[i];
		if (ch === "(") {
			if (depth === 0) start = i + 1;
			depth++;
		} else if (ch === ")") {
			depth--;
			if (depth === 0 && start !== -1) {
				const polyChunk = inner.slice(start, i);
				const rings: GeoJsonPosition[][] = [];
				const ringMatches = polyChunk.matchAll(/\(([^()]+)\)/g);
				for (const match of ringMatches) {
					const ringStr = match[1];
					if (!ringStr) continue;
					const ring: GeoJsonPosition[] = ringStr
						.split(",")
						.map((pt) => {
							const [xStr, yStr] = pt.trim().split(/\s+/);
							return [Number(xStr), Number(yStr)] as GeoJsonPosition;
						});
					rings.push(ring);
				}
				polygons.push(rings);
				start = -1;
			}
		}
	}

	return { type: "MultiPolygon", coordinates: polygons };
}

function parseEwkbHexMultiPolygon(hex: string): GeoJsonMultiPolygon {
	const bytes = new Uint8Array(hex.length / 2);
	for (let i = 0; i < bytes.length; i++) {
		bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	const view = new DataView(bytes.buffer);
	let offset = 0;

	function readPolygon(): GeoJsonPosition[][] {
		const le = view.getUint8(offset) === 1;
		offset += 1;
		const geomType = view.getUint32(offset, le);
		offset += 4;
		if ((geomType & 0x20000000) !== 0) {
			offset += 4; // skip SRID
		}
		const numRings = view.getUint32(offset, le);
		offset += 4;
		const rings: GeoJsonPosition[][] = [];
		for (let r = 0; r < numRings; r++) {
			const numPoints = view.getUint32(offset, le);
			offset += 4;
			const ring: GeoJsonPosition[] = [];
			for (let p = 0; p < numPoints; p++) {
				const x = view.getFloat64(offset, le);
				offset += 8;
				const y = view.getFloat64(offset, le);
				offset += 8;
				ring.push([x, y]);
			}
			rings.push(ring);
		}
		return rings;
	}

	const le = view.getUint8(offset) === 1;
	offset += 1;
	const geomType = view.getUint32(offset, le);
	offset += 4;
	if ((geomType & 0x20000000) !== 0) {
		offset += 4; // skip SRID
	}
	const baseType = geomType & 0xff;
	if (baseType === 3) {
		// Single Polygon wrapped as MultiPolygon
		offset = 0;
		return { type: "MultiPolygon", coordinates: [readPolygon()] };
	}
	const numPolygons = view.getUint32(offset, le);
	offset += 4;
	const polygons: GeoJsonPosition[][][] = [];
	for (let i = 0; i < numPolygons; i++) {
		polygons.push(readPolygon());
	}
	return { type: "MultiPolygon", coordinates: polygons };
}
