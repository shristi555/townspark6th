import { MapPin } from "lucide-react";

import { AppImage } from "../image/app-image";
import { formatCoordinates } from "./geocode";

interface MapViewOnlyProps {
	latLng: LatLong;
	placeName: string;
	heading?: string;
	zoom?: number;
	/** Optional radius overlay in meters (omitted when undefined) */
	circleSize?: number;
	className?: string;
}

const TILE_SIZE = 256;
const OFFSETS = [-1, 0, 1] as const;

function getTileProjection(lat: number, lng: number, zoom: number) {
	const n = 2 ** zoom;
	const latRad = (lat * Math.PI) / 180;

	const xExact = ((lng + 180) / 360) * n;
	const yExact = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

	const centerX = Math.floor(xExact);
	const centerY = Math.floor(yExact);

	// Exact pixel position of (lat, lng) inside the 3x3 (768x768) tile grid
	const pinX = TILE_SIZE + (xExact - centerX) * TILE_SIZE;
	const pinY = TILE_SIZE + (yExact - centerY) * TILE_SIZE;

	const metersPerPixel = (156543.03392 * Math.cos(latRad)) / n;

	return { centerX, centerY, pinX, pinY, n, metersPerPixel };
}

export function MapViewOnly({
	latLng,
	placeName,
	heading = "Exact Location",
	zoom = 16,
	circleSize,
	className = "",
}: MapViewOnlyProps) {
	const [lat, lng] = latLng;
	const { centerX, centerY, pinX, pinY, n, metersPerPixel } = getTileProjection(lat, lng, zoom);

	const circleDiameterPx =
		circleSize !== undefined ? (circleSize / metersPerPixel) * 2 : undefined;

	return (
		<section aria-label={heading} className={`flex flex-col gap-2.5 ${className}`}>
			{heading && (
				<h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
					{heading}
				</h3>
			)}

			{/* Static 3x3 Slippy Map Tile Viewport (0 KB JS) */}
			<div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container select-none">
				<div
					aria-hidden="true"
					style={{
						width: TILE_SIZE * 3,
						height: TILE_SIZE * 3,
						transform: `translate(${-pinX}px, ${-pinY}px)`,
					}}
					className="pointer-events-none absolute left-1/2 top-1/2 grid grid-cols-3 grid-rows-3">
					{OFFSETS.flatMap((dy) =>
						OFFSETS.map((dx) => {
							const tx = (((centerX + dx) % n) + n) % n;
							const ty = centerY + dy;
							if (ty < 0 || ty >= n) {
								return <div key={`${dx}-${dy}`} className="h-[256px] w-[256px]" />;
							}

							return (
								<AppImage
									key={`${tx}-${ty}`}
									src={`https://a.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${tx}/${ty}@2x.png`}
									alt=""
									width={TILE_SIZE}
									height={TILE_SIZE}
									loading="lazy"
									decoding="async"
									className="block h-[256px] w-[256px] max-w-none"
								/>
							);
						}),
					)}
				</div>

				{/* Optional Radius Circle */}
				{circleDiameterPx !== undefined && (
					<div
						aria-hidden="true"
						style={{
							width: circleDiameterPx,
							height: circleDiameterPx,
						}}
						className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-blue-600/80 bg-blue-500/15"
					/>
				)}

				{/* Center Pin */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-blue-600 text-white shadow-md">
					<MapPin className="h-5 w-5" />
				</div>

				{/* Required OSM / CARTO Attribution */}
				<a
					href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`}
					target="_blank"
					rel="noopener noreferrer"
					className="absolute bottom-1.5 right-1.5 z-10 rounded bg-white/85 px-1.5 py-0.5 text-[10px] text-slate-700 hover:underline dark:bg-slate-900/80 dark:text-slate-300">
					© OpenStreetMap · CARTO
				</a>
			</div>

			{/* Place Name & Coordinates */}
			<div className="flex flex-col gap-0.5">
				<p className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
					{placeName}
				</p>
				<p className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
					{formatCoordinates(latLng)}
				</p>
			</div>
		</section>
	);
}
