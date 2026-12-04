import * as React from "react";

interface UseListActions<T> {
	/**
	 * Replace the entire list with a new array.
	 */
	set: (list: T[]) => void;

	/**
	 * Append an element to the end of the list.
	 */
	push: (element: T) => void;

	/**
	 * Remove an element at the specified index.
	 */
	removeAt: (index: number) => void;

	/**
	 * Insert an element at the specified index.
	 */
	insertAt: (index: number, element: T) => void;

	/**
	 * Update an element at the specified index.
	 */
	updateAt: (index: number, element: T) => void;

	/**
	 * Remove all elements from the list.
	 */
	clear: () => void;
}

/**
 * A React hook for managing and manipulating arrays.
 *
 * This hook provides a convenient API for common list operations
 * such as adding, removing, updating, inserting, and clearing items.
 *
 * Useful for:
 *
 * - Dynamic form fields
 * - Todo lists
 * - Managing collections of data
 * - Array-based UI state
 *
 * @template T
 * @param defaultList The initial list of elements.
 *
 * @returns {[T[], UseListActions<T>]} A tuple containing:
 *
 * - `list` — The current list state.
 * - `actions` — Utility methods for manipulating the list.
 *
 * Available actions:
 *
 * - `set(list)` — Replace the entire list.
 * - `push(element)` — Append an element.
 * - `removeAt(index)` — Remove an item by index.
 * - `insertAt(index, element)` — Insert an item at an index.
 * - `updateAt(index, element)` — Replace an item at an index.
 * - `clear()` — Remove all items.
 *
 * @example
 * ```tsx
 * const [todos, { push, removeAt, clear }] = useList<string>([]);
 *
 * push("Learn React Hooks");
 *
 * removeAt(0);
 *
 * clear();
 * ```
 */
export function useList<T>(defaultList: T[] = []): [T[], UseListActions<T>] {
	const [list, setList] = React.useState<T[]>(defaultList);

	const set = React.useCallback((l: T[]) => {
		setList(l);
	}, []);

	const push = React.useCallback((element: T) => {
		setList((l) => [...l, element]);
	}, []);

	const removeAt = React.useCallback((index: number) => {
		setList((l) => [...l.slice(0, index), ...l.slice(index + 1)]);
	}, []);

	const insertAt = React.useCallback((index: number, element: T) => {
		setList((l) => [...l.slice(0, index), element, ...l.slice(index)]);
	}, []);

	const updateAt = React.useCallback((index: number, element: T) => {
		setList((l) => l.map((e, i) => (i === index ? element : e)));
	}, []);

	const clear = React.useCallback(() => {
		setList([]);
	}, []);

	return [
		list,
		{
			set,
			push,
			removeAt,
			insertAt,
			updateAt,
			clear,
		},
	];
}
