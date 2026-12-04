import * as React from "react";

interface WindowScrollState {
	x: number;
	y: number;

	total: {
		x: number;
		y: number;
	};

	scrolled: {
		x: number;
		y: number;
	};
}

type ScrollToFn = {
	(options: ScrollToOptions): void;
	(x: number, y: number): void;
};

const isBrowser = typeof window !== "undefined";

/**
 * Optimized hook for tracking window scroll position.
 *
 * Features:
 * - requestAnimationFrame batching
 * - SSR safe
 * - prevents unnecessary re-renders
 * - passive event listeners
 * - avoids layout thrashing
 */
export function useWindowScroll(): [WindowScrollState, ScrollToFn] {
	const frame = React.useRef<number | null>(null);

	const [state, setState] = React.useState<WindowScrollState>(() => ({
		x: 0,
		y: 0,
		total: {
			x: 0,
			y: 0,
		},
		scrolled: {
			x: 0,
			y: 0,
		},
	}));

	const scrollTo = React.useCallback<ScrollToFn>(
		(...args: [ScrollToOptions] | [number, number]) => {
			if (!isBrowser) return;

			if (typeof args[0] === "object") {
				window.scrollTo(args[0]);
			} else {
				window.scrollTo(args[0] as number, args[1] as number);
			}
		},
		[],
	);

	React.useEffect(() => {
		if (!isBrowser) return;

		const updateScroll = () => {
			frame.current = null;

			const doc = document.documentElement;

			const totalX = doc.scrollWidth - window.innerWidth;

			const totalY = doc.scrollHeight - window.innerHeight;

			const x = window.scrollX;
			const y = window.scrollY;

			const nextState: WindowScrollState = {
				x,
				y,
				total: {
					x: totalX,
					y: totalY,
				},
				scrolled: {
					x: totalX > 0 ? (x / totalX) * 100 : 0,
					y: totalY > 0 ? (y / totalY) * 100 : 0,
				},
			};

			setState((prev) => {
				// Prevent unnecessary renders
				if (
					prev.x === nextState.x &&
					prev.y === nextState.y &&
					prev.total.x === nextState.total.x &&
					prev.total.y === nextState.total.y
				) {
					return prev;
				}

				return nextState;
			});
		};

		const handleScroll = () => {
			// Batch updates into a single paint frame
			if (frame.current == null) {
				frame.current = window.requestAnimationFrame(updateScroll);
			}
		};

		handleScroll();

		window.addEventListener("scroll", handleScroll, {
			passive: true,
		});

		return () => {
			window.removeEventListener("scroll", handleScroll);

			if (frame.current != null) {
				cancelAnimationFrame(frame.current);
			}
		};
	}, []);

	return [state, scrollTo];
}

interface WindowSize {
	width: number;
	height: number;
}

/**
 * Optimized hook for tracking window size.
 *
 * Features:
 * - SSR safe
 * - requestAnimationFrame batching
 * - avoids resize spam
 * - prevents unnecessary re-renders
 */
export function useWindowSize(): WindowSize {
	const frame = React.useRef<number | null>(null);

	const [size, setSize] = React.useState<WindowSize>(() => ({
		width: isBrowser ? window.innerWidth : 0,
		height: isBrowser ? window.innerHeight : 0,
	}));

	React.useEffect(() => {
		if (!isBrowser) return;

		const updateSize = () => {
			frame.current = null;

			const width = window.innerWidth;
			const height = window.innerHeight;

			setSize((prev) => {
				if (prev.width === width && prev.height === height) {
					return prev;
				}

				return {
					width,
					height,
				};
			});
		};

		const handleResize = () => {
			if (frame.current == null) {
				frame.current = window.requestAnimationFrame(updateSize);
			}
		};

		handleResize();

		window.addEventListener("resize", handleResize, {
			passive: true,
		});

		return () => {
			window.removeEventListener("resize", handleResize);

			if (frame.current != null) {
				cancelAnimationFrame(frame.current);
			}
		};
	}, []);

	return size;
}
