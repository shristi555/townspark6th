import * as React from "react";

interface MouseState {
	x: number;
	y: number;

	elementX: number;
	elementY: number;

	elementPositionX: number;
	elementPositionY: number;
}

const isBrowser = typeof window !== "undefined";

/**
 * Optimized mouse tracking hook.
 *
 * Prevents performance issues by:
 * - batching updates via requestAnimationFrame
 * - reducing React re-renders
 * - avoiding layout thrashing on every mousemove event
 */
export function useMouse(): [MouseState, React.RefObject<HTMLElement | null>] {
	const ref = React.useRef<HTMLElement | null>(null);

	const frame = React.useRef<number | null>(null);

	const latestEvent = React.useRef<MouseEvent | null>(null);

	const elementCache = React.useRef<{
		el: HTMLElement | null;
		left: number;
		top: number;
		scrollX: number;
		scrollY: number;
	}>({
		el: null,
		left: 0,
		top: 0,
		scrollX: 0,
		scrollY: 0,
	});

	const [state, setState] = React.useState<MouseState>(() => ({
		x: 0,
		y: 0,
		elementX: 0,
		elementY: 0,
		elementPositionX: 0,
		elementPositionY: 0,
	}));

	const update = React.useCallback(() => {
		frame.current = null;

		const event = latestEvent.current;
		if (!event) return;

		const nextState: MouseState = {
			x: event.pageX,
			y: event.pageY,
			elementX: 0,
			elementY: 0,
			elementPositionX: 0,
			elementPositionY: 0,
		};

		const el = ref.current;

		if (el) {
			let cache = elementCache.current;

			// recalc only if element changes
			if (cache.el !== el) {
				const rect = el.getBoundingClientRect();

				cache = {
					el,
					left: rect.left,
					top: rect.top,
					scrollX: window.scrollX,
					scrollY: window.scrollY,
				};

				elementCache.current = cache;
			}

			const elementPositionX = cache.left + cache.scrollX;
			const elementPositionY = cache.top + cache.scrollY;

			nextState.elementPositionX = elementPositionX;
			nextState.elementPositionY = elementPositionY;
			nextState.elementX = event.pageX - elementPositionX;
			nextState.elementY = event.pageY - elementPositionY;
		}

		setState((prev) => {
			// avoid useless renders
			if (
				prev.x === nextState.x &&
				prev.y === nextState.y &&
				prev.elementX === nextState.elementX &&
				prev.elementY === nextState.elementY
			) {
				return prev;
			}

			return nextState;
		});
	}, []);

	const handleMouseMove = React.useCallback(
		(event: MouseEvent) => {
			latestEvent.current = event;

			if (frame.current == null) {
				frame.current = window.requestAnimationFrame(update);
			}
		},
		[update],
	);

	React.useEffect(() => {
		if (!isBrowser) return;

		document.addEventListener("mousemove", handleMouseMove, {
			passive: true,
		});

		return () => {
			document.removeEventListener("mousemove", handleMouseMove);

			if (frame.current != null) {
				cancelAnimationFrame(frame.current);
			}
		};
	}, [handleMouseMove]);

	return [state, ref];
}
