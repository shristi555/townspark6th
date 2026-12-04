import * as React from "react";

type NetworkState = "online" | "offline";

interface UseNetworkState {
	/**
	 * Whether the user is currently online.
	 */
	isOnline: boolean;

	/**
	 * Whether the user is currently offline.
	 */
	isOffline: boolean;

	/**
	 * Current network state.
	 */
	state: NetworkState;
}

const isBrowser = typeof window !== "undefined";

function subscribe(callback: () => void): () => void {
	window.addEventListener("online", callback, {
		passive: true,
	});

	window.addEventListener("offline", callback, {
		passive: true,
	});

	return () => {
		window.removeEventListener("online", callback);

		window.removeEventListener("offline", callback);
	};
}

function getSnapshot(): UseNetworkState {
	const isOnline = navigator.onLine;

	return {
		isOnline,
		isOffline: !isOnline,
		state: isOnline ? "online" : "offline",
	};
}

function getServerSnapshot(): UseNetworkState {
	return {
		isOnline: true,
		isOffline: false,
		state: "online",
	};
}

/**
 * A React hook for tracking the user's network connectivity status.
 *
 * This hook listens for browser `online` and `offline`
 * events and provides a simple reactive API.
 *
 * Useful for:
 *
 * - Offline banners
 * - Retry handling
 * - Disabling network actions
 * - Progressive web apps
 *
 * @returns {UseNetworkState} Network connectivity state.
 *
 * @example
 * ```tsx
 * const { isOnline, state } = useNetworkState();
 *
 * return (
 *   <p>
 *     Network status: {state}
 *   </p>
 * );
 * ```
 */
export function useNetworkState(): UseNetworkState {
	return React.useSyncExternalStore(
		subscribe,
		getSnapshot,
		getServerSnapshot,
	);
}
