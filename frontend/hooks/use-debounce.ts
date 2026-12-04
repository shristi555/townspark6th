import * as React from "react";

/**
 * A React hook that returns a debounced version of a value.
 *
 * The value will only update after the specified delay has
 * passed without the value changing. This is useful for:
 *
 * - Search input debouncing
 * - Reducing API requests
 * - Preventing expensive computations on rapid updates
 * - Improving performance during frequent state changes
 *
 * @template T
 * @param {T} value - The value to debounce.
 * @param {number} delay - Delay time in milliseconds.
 *
 * @returns {T} The debounced value.
 *
 * @example
 * ```tsx
 * const [search, setSearch] = React.useState("");
 * const debouncedSearch = useDebounce(search, 500);
 *
 * React.useEffect(() => {
 *   if (debouncedSearch) {
 *     fetchResults(debouncedSearch);
 *   }
 * }, [debouncedSearch]);
 * ```
 */
export function useDebounce<T>(value: T, delay: number): T {
	const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

	React.useEffect(() => {
		const handler = window.setTimeout(() => {
			setDebouncedValue(value);
		}, delay);

		return () => {
			window.clearTimeout(handler);
		};
	}, [value, delay]);

	return debouncedValue;
}
