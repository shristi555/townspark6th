// backend/src/build-types.ts
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

import { build } from "tsdown";

// Config — edit this section to add/remove type sources

const TYPE_GLOB_PATTERNS = [
	"typebox_schemas/**/*.ts", // DB / drizzle-typebox types
	"src/auth/typebox-types.ts", // Better-Auth request/response types
	"src/auth/user_class.ts",
	"src/error_handler/typebox_types.ts", // AppError / error response types
	// "src/features/**/search_filters.ts",
	// "database/search_filters/search_filter_builder.ts",
	"src/index.ts", // Elysia treaty client types
];

/** Re-export the Elysia `App` type so the frontend can reference the treaty client. */
const EXTRA_EXPORTS = ['export type { App } from "./index";'];

/** Packages kept as external imports in .d.mts (installed as frontend devDependencies). */
const KEEP_EXTERNAL = new Set(["elysia", "@sinclair/typebox", "zod", /^zod\/.*/, "better-auth"]);

const EXTERNAL_PATTERNS = [
	...[...KEEP_EXTERNAL].map((pkg) => new RegExp(`^${pkg}(?:/|$)`)),
	/^node:/,
	/^bun:/,
];

// Helpers

interface PackageJson {
	name: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
}

function findMonorepoRoot(startDir: string): string {
	let dir = path.resolve(startDir);
	while (true) {
		if (
			existsSync(path.join(dir, "backend", "package.json")) &&
			existsSync(path.join(dir, "frontend", "package.json"))
		) {
			return dir;
		}
		const parent = path.dirname(dir);
		if (parent === dir) throw new Error(`Could not find monorepo root from ${startDir}`);
		dir = parent;
	}
}

/** PascalCase names are TypeScript types; camelCase names are schemas/functions/values. */
function isTypeName(name: string): boolean {
	return /^[A-Z]/.test(name);
}

// Paths

const t0 = performance.now();
const rootDir = findMonorepoRoot(import.meta.dir);
const backendRoot = path.join(rootDir, "backend");
const tempEntry = path.join(backendRoot, "src/__types_entry.tmp.ts");
const tempTsconfig = path.join(backendRoot, "tsconfig.types.tmp.json");
const outDir = path.join(backendRoot, "dist-types");
const bundledDts = path.join(outDir, "index.d.mts");
const nextGlobalDts = path.join(rootDir, "frontend/backend.global.d.mts");

// Discover source files and read package manifests in parallel

const [backendPkg, frontendPkg, ...globResults] = await Promise.all([
	Bun.file(path.join(backendRoot, "package.json")).json() as Promise<PackageJson>,
	Bun.file(path.join(rootDir, "frontend/package.json")).json() as Promise<PackageJson>,
	...TYPE_GLOB_PATTERNS.map(async (pattern) => {
		const files: string[] = [];
		for await (const file of new Bun.Glob(pattern).scan({ cwd: backendRoot })) {
			if (!file.endsWith(".test.ts") && !file.endsWith(".spec.ts")) {
				files.push(file);
			}
		}
		return files;
	}),
]);

const typeExports = [...EXTRA_EXPORTS];
for (const file of [...new Set(globResults.flat())].sort()) {
	const noExt = file.replace(/\.ts$/, "");
	const importPath = noExt.startsWith("src/") ? `./${noExt.slice("src/".length)}` : `../${noExt}`;
	typeExports.push(`export type * from "${importPath}";`);
}

await Promise.all([
	Bun.write(tempEntry, `${typeExports.join("\n")}\n`),
	Bun.write(
		tempTsconfig,
		JSON.stringify(
			{
				extends: "./tsconfig.json",
				compilerOptions: {
					composite: false,
					incremental: false,
					declaration: true,
					emitDeclarationOnly: true,
					declarationMap: false,
					sourceMap: false,
					noEmit: false,
					skipLibCheck: true,
					skipDefaultLibCheck: true,
					types: ["bun"],
				},
				files: ["src/__types_entry.tmp.ts"],
				include: [],
			},
			null,
			2,
		),
	),
]);

// Bundle with tsdown — native tsgo + Rust oxc resolver, inline everything except elysia
try {
	await build({
		cwd: backendRoot,
		entry: { index: tempEntry },
		tsconfig: tempTsconfig,
		outDir,
		clean: true,
		fixedExtension: false,
		logLevel: "warn",
		deps: {
			neverBundle: EXTERNAL_PATTERNS,
			alwaysBundle: (id) => !EXTERNAL_PATTERNS.some((re) => re.test(id)),
			onlyBundle: false,
		},
		dts: {
			dtsOnly: true,
			sourcemap: false,
			generator: "tsgo",
			resolver: "oxc",
		},
	});
} finally {
	rmSync(tempEntry, { force: true });
	rmSync(tempTsconfig, { force: true });
}

// Read bundled .d.mts, validate, and strip non-type exports

const rawDts = await Bun.file(bundledDts).text();

if (/^type\s+[A-Za-z_$][\w$]*\s*=\s*any\s*;/m.test(rawDts)) {
	throw new Error(
		"Generated declarations contain a direct 'any' type alias. Fix the source/bundling type loss before publishing backend types.",
	);
}

const globalTypeNames = new Set<string>();

// Demote inline value exports so functions/consts stay internal (e.g. for `typeof`) and never leak
let sanitizedDts = rawDts.replace(/^export\s+(declare\s+(?:const|let|var|function)\b)/gm, "$1");

// Keep only PascalCase types in local `export { ... }` blocks
sanitizedDts = sanitizedDts.replace(
	/^export\s+(?:type\s+)?\{([^}]+)\}\s*;?(?![ \t]*from\b)/gm,
	(_full, exportList: string) => {
		const kept: string[] = [];
		for (const part of exportList.split(",")) {
			const cleaned = part.trim().replace(/^type\s+/, "");
			if (!cleaned) continue;
			const [local, alias] = cleaned.split(/\s+as\s+/);
			const exportedName = (alias ?? local)?.trim();
			if (!exportedName || !isTypeName(exportedName)) continue;
			kept.push(cleaned);
			globalTypeNames.add(exportedName);
		}
		return kept.length > 0 ? `export type { ${kept.join(", ")} };` : "";
	},
);

// Collect standalone `export [declare] type|interface|class|enum Foo`
for (const match of sanitizedDts.matchAll(
	/^export\s+(?:declare\s+)?(?:(?:abstract\s+)?class|(?:const\s+)?enum|interface|type)\s+([A-Za-z0-9_$]+)/gm,
)) {
	const name = match[1];
	if (name && isTypeName(name)) globalTypeNames.add(name);
}

const sortedTypes = [...globalTypeNames].sort();
const globalFile = `// AUTO-GENERATED by backend/src/build-types.ts — do not edit manually.
export {};

declare global {
// this is needed or else the elysias date is inferred as Date$1 and will cause ts to complain.
// adding this only will fix all the issues with Date type in the frontend
type Date$1 = Date; 
${sortedTypes.map((name) => `  type ${name} = import("${backendPkg.name}/types").${name};`).join("\n")}
}
`;

await Promise.all([Bun.write(bundledDts, sanitizedDts), Bun.write(nextGlobalDts, globalFile)]);

// Audit: warn about any remaining external packages missing from frontend deps

const installedInFrontend = new Set([
	...Object.keys(frontendPkg.dependencies ?? {}),
	...Object.keys(frontendPkg.devDependencies ?? {}),
]);

const externalImports = new Set<string>();
for (const match of sanitizedDts.matchAll(/(?:from\s+|import\()\s*["']([^./][^"']*?)["']/g)) {
	const spec = match[1];
	if (!spec || spec.startsWith("node:") || spec.startsWith("bun:")) continue;
	const pkg = spec.startsWith("@")
		? spec.split("/").slice(0, 2).join("/")
		: (spec.split("/")[0] ?? "");
	if (pkg) externalImports.add(pkg);
}

const missing = [...externalImports].filter((pkg) => !installedInFrontend.has(pkg));
if (missing.length > 0) {
	console.warn(
		`⚠ Add to frontend devDependencies so .d.mts resolves cleanly: ${missing.join(", ")}`,
	);
}

console.log(
	`✓ Wrote ${sortedTypes.length} global types → dist-types/index.d.mts & frontend/backend.global.d.mts (${(performance.now() - t0).toFixed(0)}ms)`,
);
