const CLEAN_FOR_RE =
	/^\s*(?:for(?:$|[\s_-]+|(?=[A-Z0-9])))?|[^a-zA-Z0-9]+([a-zA-Z0-9])|[^a-zA-Z0-9]+/g;

export function cleanFor(forItem: string): string {
	const result = forItem.replace(CLEAN_FOR_RE, (_, chr: string | undefined) =>
		chr ? chr.toUpperCase() : "",
	);

	return result.charAt(0).toUpperCase() + result.slice(1);
}
