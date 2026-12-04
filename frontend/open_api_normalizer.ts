import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

/**
 * Normalizes the elysia openapi spec to be compatible with swagger codegen.
 * Everything is ok but the date time is mistaken to be of any type so it is fixed here.
 */

const backendUrl = process.env.BACKEND_URL || "http://localhost:6969";
const urlPath = "/openapi/json";

const swaggerUrl = `${backendUrl}${urlPath}`;

function findGitRoot(): string | null {
	const res = spawnSync("git", ["rev-parse", "--show-toplevel"], {
		encoding: "utf-8",
	});

	if (res.status === 0 && res.stdout) {
		return res.stdout.trim();
	} else {
		console.error("Error finding git root:", res.stderr);
		return null;
	}
}

const rootDir = findGitRoot();
if (!rootDir) {
	throw new Error("Could not find git root");
}

const savePath = path.join(rootDir, "swagger_clean.json");

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Strips Elysia's invalid "File" / "Files" defaults and non-standard elysiaMeta
 * on binary file fields and arrays of binary files so Dart and Hey API generate cleanly.
 */
function fixFiles(obj: unknown): void {
	if (Array.isArray(obj)) {
		for (const item of obj) fixFiles(item);
		return;
	}
	if (!isRecord(obj)) return;

	// Single t.File()
	if ((obj.type === "string" && obj.format === "binary") || obj.elysiaMeta === "File") {
		delete obj.default;
		delete obj.elysiaMeta;
		obj.type = "string";
		obj.format = "binary";
	}

	// t.Files() / t.Array(t.File())
	if (
		obj.type === "array" &&
		isRecord(obj.items) &&
		(obj.items.format === "binary" || obj.elysiaMeta === "Files")
	) {
		delete obj.default;
		delete obj.elysiaMeta;
		delete obj.items.default;
		delete obj.items.elysiaMeta;
		obj.items.type = "string";
		obj.items.format = "binary";
	}

	for (const value of Object.values(obj)) {
		fixFiles(value);
	}
}

function isBooleanCoercionAnyOf(anyOf: unknown): boolean {
	if (!Array.isArray(anyOf) || anyOf.length !== 3) return false;

	const types = new Set(
		anyOf
			.filter(isRecord)
			.map((item) => item.type)
			.filter((t): t is string => typeof t === "string"),
	);

	return types.has("string") && types.has("number") && types.has("boolean");
}

function fixBooleanCoercion(obj: unknown, keyName: string): void {
	if (Array.isArray(obj)) {
		for (const item of obj) fixIsLiked(item);
		return;
	}
	if (!isRecord(obj)) return;

	for (const [key, value] of Object.entries(obj)) {
		if (key === keyName && isRecord(value) && isBooleanCoercionAnyOf(value.anyOf)) {
			delete value.anyOf;
			delete value.error;
			value.type = "boolean";

			if (Array.isArray(value.examples)) {
				value.examples = value.examples.filter((ex) => typeof ex === "boolean");
			}
		}

		fixIsLiked(value);
	}
}

/**
 * Normalizes the Drizzle SQLite 0/1 boolean-coercion union on `isLiked`
 * down to a plain boolean schema for Dart and Zod codegen.
 */
function fixIsLiked(obj: unknown): void {
	fixBooleanCoercion(obj, "isLiked");
	fixBooleanCoercion(obj, "isFeatured");
}

/**
 * Cleans the openapi spec by removing the $id property from all objects recursively.
 * It mutates the object in place.
 * the dart codegen crashed with the $id property,
 * and surprisingly neither hey api nor the dart codegenerator complained about it,
 * so putting this property is not necessary and it is removed to avoid any future issues.
 *
 * @param obj the openapi spec
 */
function clean(obj: unknown): void {
	if (Array.isArray(obj)) {
		for (const item of obj) {
			clean(item);
		}
	} else if (obj !== null && typeof obj === "object") {
		const record = obj as Record<string, unknown>;
		delete record["$id"];

		// Fix empty object schemas that crash openapi-generator
		if (
			record.type === "object" &&
			(!record.properties || Object.keys(record.properties as object).length === 0)
		) {
			// If it's a loose object with no properties, convert it to a generic free-form map
			// or give it an artificial safe property so codegen doesn't break.
			record.additionalProperties = true;
		}

		for (const value of Object.values(record)) {
			clean(value);
		}
	}
}

/**
 * Elysia t.Date is the union of string, number or date and the codegen will output it as any type
 * hey api may use zod union but the dart codegen will use dynamic which is not what we want,
 * so we fix it in our end
 *
 * @param anyOf
 * @returns
 */
function isDateTimeAnyOf(anyOf: unknown): boolean {
	if (!Array.isArray(anyOf) || anyOf.length !== 3) {
		return false;
	}

	let hasDateTime = false;
	let hasDate = false;
	let hasNumber = false;

	for (const item of anyOf) {
		if (item === null || typeof item !== "object") return false;
		const rec = item as Record<string, unknown>;

		if (rec.type === "string" && rec.format === "date-time") {
			hasDateTime = true;
		} else if (rec.type === "string" && rec.format === "date") {
			hasDate = true;
		} else if (rec.type === "number") {
			hasNumber = true;
		}
	}

	return hasDateTime && hasDate && hasNumber;
}

/**
 * Scans the object and recursively fixes any date-time properties to be of type string with format date-time.
 *
 * @param obj the object to be fixed
 */
function fixDateTime(obj: unknown): void {
	if (Array.isArray(obj)) {
		for (const item of obj) {
			fixDateTime(item);
		}
	} else if (obj !== null && typeof obj === "object") {
		const record = obj as Record<string, unknown>;

		if (isDateTimeAnyOf(record.anyOf)) {
			delete record.anyOf;
			record.format = "date-time";
			record.type = "string";
		}

		for (const value of Object.values(record)) {
			fixDateTime(value);
		}
	}
}

/**
 * Extracts the numeric schema branch when an `anyOf` represents Elysia's `t.Numeric()`
 * (a 2-element union of `{ type: "string", format: "numeric" }` and `{ type: "number" | "integer" }`).
 */
function getNumericNumberBranch(anyOf: unknown): Record<string, unknown> | null {
	if (!Array.isArray(anyOf) || anyOf.length !== 2) {
		return null;
	}

	let hasNumericString = false;
	let numberBranch: Record<string, unknown> | null = null;

	for (const item of anyOf) {
		if (!isRecord(item)) return null;

		if (item.type === "string" && item.format === "numeric") {
			hasNumericString = true;
		} else if (item.type === "number" || item.type === "integer") {
			numberBranch = item;
		} else {
			return null;
		}
	}

	return hasNumericString ? numberBranch : null;
}

/**
 * Normalizes Elysia's `t.Numeric()` `anyOf` union down to a plain `number` schema
 * so Hey API and Dart codegen infer `number` instead of a `string | number` union.
 */
function fixNumeric(obj: unknown): void {
	if (Array.isArray(obj)) {
		for (const item of obj) {
			fixNumeric(item);
		}
		return;
	}
	if (!isRecord(obj)) return;

	const numberBranch = getNumericNumberBranch(obj.anyOf);
	if (numberBranch) {
		delete obj.anyOf;
		Object.assign(obj, numberBranch);
	}

	for (const value of Object.values(obj)) {
		fixNumeric(value);
	}
}

const STRIP_ENUM_DEFAULT_FIELDS = new Set<string>([
	"postType",
	// Add other enum field names here as needed
]);

function stripDefaultIfEnum(schema: unknown): void {
	if (isRecord(schema) && Array.isArray(schema.enum) && "default" in schema) {
		delete schema.default;
	}
}

/**
 * Removes the `default` field from enum schemas matching `STRIP_ENUM_DEFAULT_FIELDS`
 * while leaving all other enums (e.g. `searchField`) untouched.
 */
function fixEnumValues(obj: unknown): void {
	if (Array.isArray(obj)) {
		for (const item of obj) {
			fixEnumValues(item);
		}
		return;
	}
	if (!isRecord(obj)) return;

	// Handles OpenAPI query/path/header parameters: { name: "postType", schema: { enum: [...], default: ... } }
	if (typeof obj.name === "string" && STRIP_ENUM_DEFAULT_FIELDS.has(obj.name)) {
		stripDefaultIfEnum(obj.schema);
	}

	for (const [key, value] of Object.entries(obj)) {
		// Handles schema properties: { postType: { enum: [...], default: ... } }
		if (STRIP_ENUM_DEFAULT_FIELDS.has(key)) {
			stripDefaultIfEnum(value);
		}

		fixEnumValues(value);
	}
}

async function downloadAndFixSwaggerSpec() {
	const response = await fetch(swaggerUrl);

	if (!response.ok) {
		throw new Error(
			`Failed to fetch swagger spec from ${swaggerUrl}: ${response.status} ${response.statusText}`,
		);
	}

	const spec: unknown = await response.json();
	clean(spec);
	fixDateTime(spec);
	fixNumeric(spec);
	fixFiles(spec);
	fixIsLiked(spec);
	fixEnumValues(spec);

	// Save the cleaned spec to a file
	fs.writeFileSync(savePath, JSON.stringify(spec, null, 2), "utf-8");
	console.log(`Swagger spec downloaded and cleaned. Saved to ${savePath}`);

	// Run a formatter once via npx/prettier (or change to your preferred formatter command)
	spawnSync("npx", ["prettier", "--write", savePath], {
		stdio: "inherit",
		shell: true,
	});
}

downloadAndFixSwaggerSpec().catch((err) => {
	console.error("Error downloading and fixing swagger spec:", err);
	process.exit(1);
});
