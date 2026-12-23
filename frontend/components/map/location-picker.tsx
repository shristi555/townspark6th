"use client";

import { Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DynamicLeafletCanvas } from "./dynamic-map";
import {
	formatCoordinates,
	type LocationValue,
	type PlaceSuggestion,
	reverseGeocode,
	searchPlaces,
} from "./geocode";

interface LocationPickerProps {
	initialLatLng: LatLong;
	/** Controlled coordinates for syncing external updates (e.g. RHF reset/setValue). */
	value?: LatLong;
	/** Radius in meters. Leave undefined to hide the circle. */
	circleSize?: number;
	heading?: string;
	/** Automatically request browser GPS once on mount, falling back silently to initialLatLng. */
	autoLocate?: boolean;
	/** Highlight border when field validation fails. */
	invalid?: boolean;
	onChange?: (value: LocationValue) => void;
	className?: string;
}

export function LocationPicker({
	initialLatLng,
	value,
	circleSize,
	heading = "Pinpoint Exact Location",
	autoLocate = false,
	invalid = false,
	onChange,
	className = "",
}: LocationPickerProps) {
	const [latLng, setLatLng] = useState<LatLong>(value ?? initialLatLng);
	const [placeName, setPlaceName] = useState<string>("");
	const [isResolving, setIsResolving] = useState(false);
	const [isLocating, setIsLocating] = useState(false);
	const [geoError, setGeoError] = useState<string | null>(null);

	// Autocomplete state
	const [query, setQuery] = useState("");
	const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
	const [isSearching, setIsSearching] = useState(false);
	const [isDropdownOpen, setIsDropdownOpen] = useState(false);

	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;

	const reverseAbortRef = useRef<AbortController | null>(null);
	const skipNextReverseRef = useRef(false);
	const hasUserInteractedRef = useRef(false);

	// Sync external controlled value (e.g. form.reset() or form.setValue())
	useEffect(() => {
		if (!value) return;
		setLatLng((prev) => {
			const changed =
				Math.abs(prev[0] - value[0]) > 1e-6 || Math.abs(prev[1] - value[1]) > 1e-6;
			return changed ? value : prev;
		});
	}, [value]);

	// One-shot automatic GPS lookup on mount if requested
	useEffect(() => {
		if (!autoLocate || !("geolocation" in navigator)) return;

		let active = true;
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				if (active && !hasUserInteractedRef.current) {
					setLatLng([pos.coords.latitude, pos.coords.longitude]);
				}
			},
			() => {
				// Silently keep fallback initialLatLng if permission is denied or unavailable
			},
			{ enableHighAccuracy: true, timeout: 10000 },
		);

		return () => {
			active = false;
		};
	}, [autoLocate]);

	// Reverse-geocode whenever coordinates change (unless already resolved from search)
	useEffect(() => {
		if (skipNextReverseRef.current) {
			skipNextReverseRef.current = false;
			return;
		}

		reverseAbortRef.current?.abort();
		const controller = new AbortController();
		reverseAbortRef.current = controller;

		setIsResolving(true);
		// oxlint-disable-next-line promise/prefer-await-to-then
		void reverseGeocode(latLng, controller.signal).then((resolved) => {
			if (controller.signal.aborted) return;
			setPlaceName(resolved);
			setIsResolving(false);
			onChangeRef.current?.({ latLng, placeName: resolved });
		});

		return () => controller.abort();
	}, [latLng]);

	// Debounced live search suggestions (350ms)
	useEffect(() => {
		const trimmed = query.trim();
		if (trimmed.length < 2) {
			setSuggestions([]);
			setIsSearching(false);
			return;
		}

		const controller = new AbortController();
		setIsSearching(true);

		async function runSearch() {
			try {
				const results = await searchPlaces(trimmed, latLng, controller.signal);
				if (!controller.signal.aborted) {
					setSuggestions(results);
					setIsDropdownOpen(true);
				}
			} catch {
				// Ignore aborted requests
			} finally {
				if (!controller.signal.aborted) setIsSearching(false);
			}
		}

		const timer = setTimeout(() => {
			void runSearch();
		}, 350);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [query, latLng]);

	function handleMapSelect(nextLatLng: LatLong) {
		hasUserInteractedRef.current = true;
		setLatLng(nextLatLng);
	}

	function handleSelectSuggestion(item: PlaceSuggestion) {
		hasUserInteractedRef.current = true;
		skipNextReverseRef.current = true;
		setLatLng(item.latLng);
		setPlaceName(item.label);
		setQuery(item.label);
		setSuggestions([]);
		setIsDropdownOpen(false);
		onChangeRef.current?.({ latLng: item.latLng, placeName: item.label });
	}

	function handleUseCurrentLocation() {
		hasUserInteractedRef.current = true;
		if (!("geolocation" in navigator)) {
			setGeoError("Geolocation is not supported by your browser.");
			return;
		}

		setGeoError(null);
		setIsLocating(true);

		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setLatLng([pos.coords.latitude, pos.coords.longitude]);
				setIsLocating(false);
			},
			(err) => {
				setGeoError(err.message || "Unable to fetch GPS location.");
				setIsLocating(false);
			},
			{ enableHighAccuracy: true, timeout: 10000 },
		);
	}

	return (
		<section
			className={`flex flex-col gap-3 rounded-xl border ${
				invalid
					? "border-destructive dark:border-destructive"
					: "border-light-outline dark:border-dark-outline"
			} bg-light-surface-container dark:bg-dark-surface-container p-[clamp(1rem,2.5vw,1.5rem)] ${className}`}>
			{/* Header + GPS Button */}
			<header className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
					{heading}
				</h2>

				<button
					type="button"
					disabled={isLocating}
					onClick={handleUseCurrentLocation}
					className="inline-flex items-center gap-1.5 rounded-full border border-light-primary/30 bg-light-secondary-container dark:bg-dark-secondary-container px-3.5 py-1.5 font-label text-label-sm font-medium text-light-primary dark:text-dark-primary hover:opacity-90 disabled:opacity-60 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
					{isLocating ? (
						<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
					) : (
						<Crosshair className="h-4 w-4" aria-hidden="true" />
					)}
					<span>{isLocating ? "Locating..." : "Use My Current GPS Location"}</span>
				</button>
			</header>

			{geoError && (
				<p role="alert" className="text-xs text-red-600 dark:text-red-400">
					{geoError}
				</p>
			)}

			{/* Autocomplete Search Input */}
			<div className="relative">
				<div className="relative flex items-center">
					<Search
						className="pointer-events-none absolute left-3.5 h-4 w-4 text-light-on-surface-variant dark:text-dark-on-surface-variant"
						aria-hidden="true"
					/>
					<input
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onFocus={() => suggestions.length > 0 && setIsDropdownOpen(true)}
						onBlur={() => setTimeout(() => setIsDropdownOpen(false), 150)}
						placeholder="Search street, chowk, or municipality..."
						aria-label="Search location"
						aria-autocomplete="list"
						className="w-full rounded-lg border border-light-outline dark:border-dark-outline bg-background py-2.5 pl-10 pr-9 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
					/>
					{isSearching && (
						<Loader2
							className="absolute right-3 h-4 w-4 animate-spin text-light-on-surface-variant"
							aria-hidden="true"
						/>
					)}
				</div>

				{isDropdownOpen && suggestions.length > 0 && (
					<ul
						role="listbox"
						className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-light-outline dark:border-dark-outline bg-background shadow-lg">
						{suggestions.map((item) => (
							<li key={item.id} role="option" aria-selected={false}>
								<button
									type="button"
									onMouseDown={(e) => e.preventDefault()}
									onClick={() => handleSelectSuggestion(item)}
									className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left font-body text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high transition-colors">
									<MapPin
										className="mt-0.5 h-4 w-4 shrink-0 text-light-primary dark:text-dark-primary"
										aria-hidden="true"
									/>
									<span className="line-clamp-2">{item.label}</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</div>

			{/* Clean Interactive Map Canvas (no clutter banners) */}
			<DynamicLeafletCanvas
				latLng={latLng}
				circleSize={circleSize}
				onSelect={handleMapSelect}
			/>

			{/* Resolved Location Footer */}
			<footer className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-light-outline/70 dark:border-dark-outline/70 bg-background/60 px-3.5 py-2.5">
				<div className="min-w-0 flex-1">
					<span className="block font-label text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
						Selected Location
					</span>
					<p className="truncate font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
						{isResolving ? "Looking up place name..." : placeName || "Tap map to pin"}
					</p>
				</div>
				<span className="shrink-0 font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
					{formatCoordinates(latLng)}
				</span>
			</footer>
		</section>
	);
}
