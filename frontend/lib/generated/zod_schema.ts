import * as z from "zod";

z.config({
	customError: (iss) => {
		// Combine with schema metadata (.meta({ title: "Bio" })) for field-aware messages
		const meta = iss.schema ? z.globalRegistry.get(iss.schema) : undefined;
		const fieldName = meta?.title ?? (iss.path?.join(".") || "This field");

		if (iss.code === "too_small") {
			if (iss.origin === "string") {
				const currentLength = typeof iss.input === "string" ? iss.input.length : 0;
				return `${fieldName} must be at least ${iss.minimum} characters (currently ${currentLength}).`;
			}
			if (iss.origin === "array") {
				return `${fieldName} requires at least ${iss.minimum} item(s).`;
			}
		}

		if (iss.code === "invalid_type") {
			if (iss.input === undefined) {
				return `${fieldName} is required.`;
			}
			return `${fieldName} must be a ${iss.expected}.`;
		}

		return undefined; // Fall back to default Zod error
	},
});

export * from "../api/generated/zod.gen";
