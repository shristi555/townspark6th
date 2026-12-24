import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

type SchemaObject = Record<string, unknown>;

type EnumDefaultStrategy =
	| { mode: "keep" }
	| { mode: "strip-all" }
	| { mode: "strip-allowlist"; fields: ReadonlySet<string> };

interface NormalizationConfig {
	enumDefaults: EnumDefaultStrategy;
}

interface AnyOfResolution {
	schema: SchemaObject;
	exampleGuard?: (value: unknown) => boolean;
}

type AnyOfMatcher = (branches: SchemaObject[]) => AnyOfResolution | null;

const CONFIG: NormalizationConfig = {
	// Switch to { mode: "strip-all" } to remove all Elysia auto-injected enum defaults,
	// or { mode: "keep" } to leave them untouched.
	enumDefaults: {
		mode: "strip-allowlist",
		fields: new Set(["postType"]),
	},
};

const BOOLEAN_COERCION_TYPES = new Set(["string", "number", "boolean"]);
const DISALLOWED_COERCION_KEYS = new Set([
	"enum",
	"const",
	"properties",
	"items",
	"$ref",
	"allOf",
	"oneOf",
	"anyOf",
]);

function isRecord(value: unknown): value is SchemaObject {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNullSchema(node: SchemaObject): boolean {
	return node.type === "null";
}

function mergeMissingMetadata(target: SchemaObject, source: SchemaObject): void {
	for (const [key, value] of Object.entries(source)) {
		if (target[key] === undefined) {
			target[key] = value;
		}
	}
}

function filterExamples(node: SchemaObject, guard: (value: unknown) => boolean): void {
	if (!Array.isArray(node.examples)) return;

	const filtered = node.examples.filter(guard);
	if (filtered.length > 0) {
		node.examples = filtered;
	} else {
		delete node.examples;
	}
}

/**
 * Post-order recursive traversal so nested schemas (e.g. inner `anyOf` inside
 * boolean coercion or `t.Nullable(...)`) are normalized before their parents.
 */
function walkBottomUp(
	value: unknown,
	visit: (node: SchemaObject, key?: string) => void,
	key?: string,
): void {
	if (Array.isArray(value)) {
		for (const item of value) {
			walkBottomUp(item, visit);
		}
		return;
	}

	if (!isRecord(value)) return;

	for (const [childKey, childValue] of Object.entries(value)) {
		walkBottomUp(childValue, visit, childKey);
	}

	visit(value, key);
}

// ---------------------------------------------------------------------------
// anyOf Matchers
// ---------------------------------------------------------------------------

/** Elysia `t.Numeric()` -> string(format: "numeric") | number | integer */
function matchNumeric(branches: SchemaObject[]): AnyOfResolution | null {
	if (branches.length !== 2) return null;

	let hasNumericString = false;
	let numberBranch: SchemaObject | null = null;

	for (const branch of branches) {
		if (branch.type === "string" && branch.format === "numeric") {
			hasNumericString = true;
		} else if (branch.type === "number" || branch.type === "integer") {
			numberBranch = branch;
		} else {
			return null;
		}
	}

	if (!hasNumericString || !numberBranch) return null;

	return {
		schema: numberBranch,
		exampleGuard: (v) => typeof v === "number",
	};
}

/** Elysia `t.Date()` -> string(date-time) | string(date) | number */
function matchDateTime(branches: SchemaObject[]): AnyOfResolution | null {
	if (branches.length !== 3) return null;

	let dateTimeBranch: SchemaObject | null = null;
	let hasDate = false;
	let hasNumber = false;

	for (const branch of branches) {
		if (branch.type === "string" && branch.format === "date-time") {
			dateTimeBranch = branch;
		} else if (branch.type === "string" && branch.format === "date") {
			hasDate = true;
		} else if (branch.type === "number") {
			hasNumber = true;
		} else {
			return null;
		}
	}

	if (!dateTimeBranch || !hasDate || !hasNumber) return null;

	return {
		schema: { ...dateTimeBranch, type: "string", format: "date-time" },
		exampleGuard: (v) => typeof v === "string",
	};
}

/** Elysia `t.BooleanString()` -> boolean | string(format: "boolean") */
function matchBooleanString(branches: SchemaObject[]): AnyOfResolution | null {
	if (branches.length !== 2) return null;

	let booleanBranch: SchemaObject | null = null;
	let hasBooleanString = false;

	for (const branch of branches) {
		if (branch.type === "boolean") {
			booleanBranch = branch;
		} else if (branch.type === "string" && branch.format === "boolean") {
			hasBooleanString = true;
		} else {
			return null;
		}
	}

	if (!booleanBranch || !hasBooleanString) return null;

	return {
		schema: { ...booleanBranch, type: "boolean" },
		exampleGuard: (v) => typeof v === "boolean",
	};
}

function isPlainBooleanCoercionBranch(branch: SchemaObject): boolean {
	if (typeof branch.type !== "string" || !BOOLEAN_COERCION_TYPES.has(branch.type)) {
		return false;
	}

	for (const key of Object.keys(branch)) {
		if (DISALLOWED_COERCION_KEYS.has(key)) return false;
	}

	return branch.format === undefined || branch.format === "boolean";
}

/**
 * Custom Drizzle boolean coercion -> string | number | boolean
 * Works whether or not a nested `BooleanString` branch was present, because
 * post-order traversal collapses the inner branch to `{ type: "boolean" }` first.
 */
function matchBooleanCoercion(branches: SchemaObject[]): AnyOfResolution | null {
	if (branches.length < 3) return null;

	const seenTypes = new Set<string>();
	let booleanBranch: SchemaObject | null = null;

	for (const branch of branches) {
		if (!isPlainBooleanCoercionBranch(branch)) return null;
		const type = branch.type as string;
		seenTypes.add(type);
		if (type === "boolean" && !booleanBranch) {
			booleanBranch = branch;
		}
	}

	if (seenTypes.size !== BOOLEAN_COERCION_TYPES.size || !booleanBranch) {
		return null;
	}

	return {
		schema: { ...booleanBranch, type: "boolean" },
		exampleGuard: (v) => typeof v === "boolean",
	};
}

const ANY_OF_MATCHERS: readonly AnyOfMatcher[] = [
	matchNumeric,
	matchDateTime,
	matchBooleanString,
	matchBooleanCoercion,
];

function normalizeAnyOf(node: SchemaObject): void {
	if (!Array.isArray(node.anyOf)) return;

	const branches = node.anyOf.filter(isRecord);
	if (branches.length !== node.anyOf.length) return;

	const nonNullBranches = branches.filter((branch) => !isNullSchema(branch));
	const isNullable = nonNullBranches.length < branches.length;

	let resolution: AnyOfResolution | null = null;
	for (const match of ANY_OF_MATCHERS) {
		resolution = match(nonNullBranches);
		if (resolution) break;
	}

	// Handle `t.Nullable(T)` when T is a single non-$ref schema
	if (
		!resolution &&
		isNullable &&
		nonNullBranches.length === 1 &&
		!("$ref" in nonNullBranches[0]!)
	) {
		resolution = { schema: nonNullBranches[0]! };
	}

	if (!resolution) return;

	delete node.anyOf;
	mergeMissingMetadata(node, resolution.schema);

	if (resolution.schema.type !== undefined) {
		node.type = resolution.schema.type;
	}
	if (resolution.schema.format !== undefined) {
		node.format = resolution.schema.format;
	}
	if (isNullable) {
		node.nullable = true;
	}
	if (resolution.exampleGuard) {
		filterExamples(node, resolution.exampleGuard);
	}
}

// ---------------------------------------------------------------------------
// Schema Normalization Rules
// ---------------------------------------------------------------------------

function normalizeFiles(node: SchemaObject): void {
	// Single t.File()
	if ((node.type === "string" && node.format === "binary") || node.elysiaMeta === "File") {
		delete node.default;
		delete node.elysiaMeta;
		node.type = "string";
		node.format = "binary";

		if (node.maxSize) {
			node["x-max-file-size"] = node.maxSize;
		}

		if (node.allowedTypes) {
			node["x-allowed-types"] = node.allowedTypes;
			delete node.allowedTypes;
		}

		return;
	}

	// Multiple t.Files() / t.Array(t.File())
	if (
		node.type === "array" &&
		isRecord(node.items) &&
		(node.items.format === "binary" ||
			node.elysiaMeta === "Files" ||
			node.items.elysiaMeta === "File")
	) {
		delete node.default;
		delete node.elysiaMeta;
		delete node.items.default;
		delete node.items.elysiaMeta;
		node.items.type = "string";
		node.items.format = "binary";
	}
}

function shouldStripEnumDefault(
	fieldName: string | undefined,
	strategy: EnumDefaultStrategy,
): boolean {
	switch (strategy.mode) {
		case "keep":
			return false;
		case "strip-all":
			return true;
		case "strip-allowlist":
			return fieldName !== undefined && strategy.fields.has(fieldName);
	}
}

function normalizeEnumDefaults(
	node: SchemaObject,
	key: string | undefined,
	strategy: EnumDefaultStrategy,
): void {
	// OpenAPI parameter objects: { name: "postType", schema: { enum: [...], default: ... } }
	if (
		typeof node.name === "string" &&
		isRecord(node.schema) &&
		Array.isArray(node.schema.enum) &&
		"default" in node.schema &&
		shouldStripEnumDefault(node.name, strategy)
	) {
		delete node.schema.default;
	}

	// Standard schema properties: { postType: { enum: [...], default: ... } }
	if (Array.isArray(node.enum) && "default" in node && shouldStripEnumDefault(key, strategy)) {
		delete node.default;
	}
}

function normalizeEmptyObjects(node: SchemaObject): void {
	if (node.type !== "object") return;

	const hasProperties = isRecord(node.properties) && Object.keys(node.properties).length > 0;

	if (!hasProperties && node.additionalProperties === undefined) {
		node.additionalProperties = true;
	}
}

/**
 * Elysia's `t.Ref("Id")` emits a bare `{ $ref: "Id" }`. @elysia/openapi only rewrites
 * these to `#/components/schemas/Id` for bodies/responses; query/path/header parameters
 * (flattened from the object schema) keep the bare id. Fix those here.
 *
 * In OpenAPI 3.0, siblings of `$ref` (nullable, default, description) are ignored by
 * tooling, so when present the ref is wrapped as `allOf: [{ $ref }]` (the standard 3.0 idiom).
 */
function normalizeRefs(node: SchemaObject): void {
	if (typeof node.$ref !== "string") return;

	if (!node.$ref.startsWith("#")) {
		node.$ref = `#/components/schemas/${node.$ref}`;
	}

	const siblingKeys = Object.keys(node).filter((k) => k !== "$ref");
	if (siblingKeys.length === 0) return;

	const ref = node.$ref;
	delete node.$ref;
	node.allOf = [{ $ref: ref }];
}

function findUnresolvedRefs(spec: unknown): string[] {
	const root = spec as { components?: { schemas?: Record<string, unknown> } };
	const known = new Set(Object.keys(root.components?.schemas ?? {}));
	const missing = new Set<string>();
	const prefix = "#/components/schemas/";

	walkBottomUp(spec, (node) => {
		if (typeof node.$ref !== "string") return;
		if (!node.$ref.startsWith(prefix) || !known.has(node.$ref.slice(prefix.length))) {
			missing.add(node.$ref);
		}
	});

	return [...missing];
}

/**
 * TypeBox's `t.Tuple([...])` emits JSON Schema Draft-07 array-form `items: [...]`
 * with `additionalItems: false`, which is invalid in OpenAPI 3.0.3 (where `items`
 * must be a single Schema Object). Convert it to valid OpenAPI 3.0.3:
 * - Homogeneous tuples (`unique.length === 1`): `items: unique[0]` with `minItems`/`maxItems`
 * - Heterogeneous tuples (`unique.length > 1`): `items: { oneOf: unique }` plus
 *   `x-tuple-items` vendor extension so `@hey-api/openapi-ts` preserves exact positional types.
 */
function normalizeTuples(node: SchemaObject): void {
	if (node.type !== "array" || !Array.isArray(node.items)) return;

	const tupleItems = node.items.filter(isRecord);
	if (tupleItems.length === 0 || tupleItems.length !== node.items.length) return;

	delete node.additionalItems;
	if (node.minItems === undefined) node.minItems = tupleItems.length;
	if (node.maxItems === undefined) node.maxItems = tupleItems.length;

	const seen = new Set<string>();
	const uniqueItems: SchemaObject[] = [];
	for (const item of tupleItems) {
		const key = JSON.stringify(item);
		if (!seen.has(key)) {
			seen.add(key);
			uniqueItems.push({ ...item });
		}
	}

	if (uniqueItems.length === 1) {
		node.items = uniqueItems[0];
	} else {
		node.items = { oneOf: uniqueItems };
		node["x-tuple-items"] = tupleItems.map((item) => ({ ...item }));
	}
}

function stripNonStandardProps(node: SchemaObject): void {
	// delete node.$id;
	// delete node.error;
	// delete node.elysiaMeta;
}

export function normalizeOpenApiSpec(spec: unknown, config: NormalizationConfig = CONFIG): unknown {
	walkBottomUp(spec, (node, key) => {
		normalizeFiles(node);
		normalizeRefs(node);
		normalizeAnyOf(node);
		normalizeTuples(node);
		normalizeEnumDefaults(node, key, config.enumDefaults);
		normalizeEmptyObjects(node);
		stripNonStandardProps(node);
	});

	return spec;
}

function findRemainingAnyOf(value: unknown, currentPath = "$", found: string[] = []): string[] {
	if (Array.isArray(value)) {
		value.forEach((item, index) => {
			findRemainingAnyOf(item, `${currentPath}[${index}]`, found);
		});
		return found;
	}

	if (!isRecord(value)) return found;

	if ("anyOf" in value) {
		found.push(currentPath);
	}

	for (const [key, child] of Object.entries(value)) {
		findRemainingAnyOf(child, `${currentPath}.${key}`, found);
	}

	return found;
}

// ---------------------------------------------------------------------------
// CLI Entrypoint
// ---------------------------------------------------------------------------

function findGitRoot(): string {
	const result = spawnSync("git", ["rev-parse", "--show-toplevel"], {
		encoding: "utf-8",
	});

	if (result.status !== 0 || !result.stdout.trim()) {
		throw new Error(`Could not find git root: ${result.stderr || "unknown error"}`);
	}

	return result.stdout.trim();
}

async function main(): Promise<void> {
	const backendUrl = process.env.BACKEND_URL || "http://localhost:3000";
	const swaggerUrl = new URL("/openapi/json", backendUrl).toString();
	const savePath = path.join(findGitRoot(), "swagger_clean.json");
	const originalSavePath = path.join(findGitRoot(), "swagger_original.json");

	process.env.SKIP_S3_CHECK = "true";
	const { app } = await import(".");

	const response = await app.handle(new Request(swaggerUrl));
	if (!response.ok) {
		throw new Error(
			`Failed to fetch OpenAPI spec from ${swaggerUrl}: ${response.status} ${response.statusText}`,
		);
	}

	const original = await response.json();
	fs.writeFileSync(originalSavePath, `${JSON.stringify(original, null, 2)}\n`, "utf-8");

	const spec = normalizeOpenApiSpec(original);
	fs.writeFileSync(savePath, `${JSON.stringify(spec, null, 2)}\n`, "utf-8");

	console.log(`Normalized OpenAPI spec saved to ${savePath}`);

	const unresolved = findUnresolvedRefs(spec);
	if (unresolved.length > 0) {
		console.warn(`Warning: unresolved $ref(s):\n  - ${unresolved.join("\n  - ")}`);
	}

	const remaining = findRemainingAnyOf(spec);
	if (remaining.length > 0) {
		console.warn(
			`Warning: ${remaining.length} unhandled anyOf schema(s) remain:\n  - ${remaining.join("\n  - ")}`,
		);
	}
}

if (import.meta.main) {
	// oxlint-disable-next-line promise/prefer-await-to-then
	main().catch((err: unknown) => {
		console.error("Error normalizing OpenAPI spec:", err);
		process.exit(1);
	});
}
