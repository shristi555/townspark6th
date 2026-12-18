import {
	type ColumnBuilderBase,
	type HasDefault,
	type HasRuntimeDefault,
	type SQL,
	type Writable,
	and,
	eq,
} from "drizzle-orm";
import type {
	PgDateConfig,
	PgNumericConfig,
	PgTextConfig,
	PgTimestampConfig,
	PgVarcharConfig,
	TimeConfig,
} from "drizzle-orm/pg-core";
import * as sqlite from "drizzle-orm/sqlite-core";
import {
	type SQLiteTextBuilderInitial,
	type SQLiteTimestampBuilderInitial,
	IndexBuilder,
	IndexBuilderOn,
} from "drizzle-orm/sqlite-core";

import type { GeoJsonMultiPolygon } from "@database/bridge/geo_utils";

export {
	type GeoJsonMultiPolygon,
	type GeoJsonPosition,
	boundingBoxDelta,
	haversineDistanceMeters,
	pointInMultiPolygon,
} from "@database/bridge/geo_utils";

// ============================================================================
// Re-export SQLite-core primitives that have no pg-core naming conflict.
// Everything overridden below is intentionally excluded from this list to
// avoid ambiguous re-export errors from TypeScript.
// ============================================================================
export {
	// utility types
	type AnySQLiteTable,
	type SQLiteColumn,
	type SQLiteColumnBuilder,
	type SQLiteTable,
	type SQLiteView,
	// column builders not overridden below
	blob,
	// constraints / indexes
	check,
	customType,
	foreignKey,
	// index, use the adapter instead
	primaryKey,
	// structural
	sqliteTable,
	sqliteTableCreator,
	sqliteView,
	unique,
} from "drizzle-orm/sqlite-core";

// ============================================================================
// 1. TABLE & STRUCTURAL ALIASES (pg-core names → sqlite-core equivalents)
// ============================================================================
export const pgTable = sqlite.sqliteTable;
export const pgTableCreator = sqlite.sqliteTableCreator;
export const pgView = sqlite.sqliteView;

/**
 * Polyfill for `pgSchema("auth")`.
 * SQLite has no native schemas; we emulate them by prefixing table names.
 */
export function pgSchema(schemaName: string) {
	return {
		table: sqlite.sqliteTableCreator((name) => `${schemaName}_${name}`),
		view: sqlite.sqliteView,
	};
}

// ============================================================================
// 2. INTERNAL ARGUMENT PARSER
//    Supports both the pg-core overloads:
//      col("name", config)  →  { name: "name", config }
//      col(config)          →  { name: undefined, config }
//      col("name")          →  { name: "name", config: undefined }
// ============================================================================
function resolveArgs<TConfig extends object>(
	a?: string | TConfig,
	b?: TConfig,
): { name?: string; config?: TConfig } {
	if (typeof a === "string") {
		return { name: a, config: b };
	}
	return { name: undefined, config: a };
}

// ============================================================================
// 3. BOOLEAN
// ============================================================================
export function boolean(name?: string) {
	return name ? sqlite.integer(name, { mode: "boolean" }) : sqlite.integer({ mode: "boolean" });
}

// ============================================================================
// 4. INTEGERS & SERIALS
// ============================================================================
export function integer(name?: string) {
	return name ? sqlite.integer(name, { mode: "number" }) : sqlite.integer({ mode: "number" });
}
export const smallint = integer;

/**
 * Maps to a plain SQLite integer.
 * Chain `.primaryKey()` for auto-increment behaviour to match PG's
 * `serial("id").primaryKey()` pattern.
 */
export function serial(name?: string) {
	return name ? sqlite.integer(name, { mode: "number" }) : sqlite.integer({ mode: "number" });
}
export const smallserial = serial;
export const bigserial = serial;

// ============================================================================
// 5. BIGINT
// ============================================================================
export function bigint(
	a?: string | { mode: "number" | "bigint" },
	b?: { mode: "number" | "bigint" },
) {
	const { name, config } = resolveArgs(a, b);
	if (config?.mode === "bigint") {
		return name ? sqlite.blob(name, { mode: "bigint" }) : sqlite.blob({ mode: "bigint" });
	}
	return name ? sqlite.integer(name, { mode: "number" }) : sqlite.integer({ mode: "number" });
}

// ============================================================================
// 6. FLOAT / REAL
// ============================================================================
export function real(name?: string) {
	return name ? sqlite.real(name) : sqlite.real();
}
/** Alias: PostgreSQL `double precision` → SQLite `real` */
export const doublePrecision = real;

// ============================================================================
// 7. NUMERIC / DECIMAL
//    SQLite stores numeric as text (same default behaviour as Drizzle PG).
//    `precision` and `scale` from PgNumericConfig have no SQLite equivalent
//    and are intentionally ignored.
// ============================================================================
export function numeric(a?: string | PgNumericConfig, b?: PgNumericConfig) {
	const { name } = resolveArgs(a, b);
	return name ? sqlite.numeric(name) : sqlite.numeric();
}
export const decimal = numeric;

// ============================================================================
// 8. STRINGS: VARCHAR & CHAR
// ============================================================================
export function varchar<
	U extends string,
	T extends Readonly<[U, ...U[]]>,
	L extends number | undefined = undefined,
>(a?: string | PgVarcharConfig<T | Writable<T>, L>, b?: PgVarcharConfig<T | Writable<T>, L>) {
	const { name, config } = resolveArgs(a, b);
	// Build opts defensively — only include defined keys to avoid confusing
	// drizzle-orm's internal type narrowing with explicit `undefined` values.
	const opts: sqlite.SQLiteTextConfig<"text", Writable<T>, L> = {};
	if (config?.enum !== undefined) opts.enum = config.enum as Writable<T>;
	if (config?.length !== undefined) opts.length = config.length;
	return name ? sqlite.text(name, opts) : sqlite.text(opts);
}
export const char = varchar;

// ============================================================================
// 9. TEXT
// ============================================================================
export function text<U extends string, T extends Readonly<[U, ...U[]]>>(
	a?: string | PgTextConfig<T | Writable<T>>,
	b?: PgTextConfig<T | Writable<T>>,
) {
	const { name, config } = resolveArgs(a, b);
	const opts: sqlite.SQLiteTextConfig<"text", Writable<T>> = {};
	if (config?.enum !== undefined) opts.enum = config.enum as Writable<T>;
	return name ? sqlite.text(name, opts) : sqlite.text(opts);
}

// ============================================================================
// 10. ENUM
//     Polyfills `pgEnum("role", ["admin", "user"])` → callable column builder
//     that also exposes `.enumValues` (identical to PG behaviour).
// ============================================================================
export function pgEnum<U extends string, T extends Readonly<[U, ...U[]]>>(
	enumName: string,
	values: T | Writable<T>,
) {
	const opts = { enum: values as Writable<T> };
	const enumFn = (name?: string) => (name ? sqlite.text(name, opts) : sqlite.text(opts));

	return Object.assign(enumFn, {
		enumName,
		enumValues: values as Writable<T>,
	});
}

// ============================================================================
// 11. UUID
//     PG's `uuid().defaultRandom()` calls `gen_random_uuid()` in SQL.
//     We polyfill it via Bun's native `Bun.randomUUIDv7()` JS default fn.
//
//     Type strategy:
//       - Use the drizzle-exported `SQLiteTextBuilderInitial` (a concrete named
//         type, safe to reference) rather than `ReturnType<typeof sqlite.text<"">>`
//         which fails because `sqlite.text` is overloaded and cannot take a
//         type-argument in `typeof` position.
//       - `.defaultRandom()` mirrors what `$defaultFn` returns:
//         `HasRuntimeDefault<HasDefault<Base>>`.
// ============================================================================
type TextBase = SQLiteTextBuilderInitial<"", [string, ...string[]], undefined>;
type TextBuilderWithDefaultRandom = TextBase & {
	defaultRandom<T extends ColumnBuilderBase>(
		this: T,
	): T & { _: { hasDefault: true; hasRuntimeDefault: true } };
};

export function uuid(name?: string): TextBuilderWithDefaultRandom {
	const builder = (name ? sqlite.text(name) : sqlite.text()) as TextBuilderWithDefaultRandom;
	builder.defaultRandom = function <T extends ColumnBuilderBase>(this: T) {
		return (this as unknown as TextBase).$defaultFn(() => Bun.randomUUIDv7()) as unknown as T & {
			_: { hasDefault: true; hasRuntimeDefault: true };
		};
	};
	return builder;
}

// ============================================================================
// 12. JSON & JSONB
//     SQLite stores JSON as text; mode:"json" makes Drizzle auto-serialise.
// ============================================================================
export function json(name?: string) {
	return name ? sqlite.text(name, { mode: "json" }) : sqlite.text({ mode: "json" });
}
/** Alias: PostgreSQL `jsonb` → SQLite `text` with mode:"json" */
export const jsonb = json;

// ============================================================================
// 13. TIMESTAMPS
//     PG's `timestamp` has two modes: "date" (JS Date) and "string" (ISO str).
//     We preserve both on SQLite:
//       • mode:"date"   → integer column (timestamp_ms, stored as ms since epoch)
//       • mode:"string" → text column   (stored as ISO-8601 string)
//
//     `.defaultNow()` is polyfilled with a JS-side `$defaultFn` so millisecond
//     precision works on SQLite (which has no `now()` with ms resolution).
//     The SQLiteTimestampBuilderInitial already declares `.defaultNow()` natively
//     (it returns `HasDefault<this>`), so our augmented type is compatible.
//
//     `precision` and `withTimezone` from PgTimestampConfig are silently ignored
//     — SQLite has no native support for either.
// ============================================================================
type TimestampBase = SQLiteTimestampBuilderInitial<"">;
type TimestampBuilderWithDefaultNow = TimestampBase & {
	defaultNow: () => HasRuntimeDefault<HasDefault<TimestampBase>>;
};

type TextBuilderWithDefaultNow = TextBase & {
	defaultNow: () => HasRuntimeDefault<HasDefault<TextBase>>;
};

export function timestamp<TMode extends "date" | "string" = "date">(
	a?: string | PgTimestampConfig<TMode>,
	b?: PgTimestampConfig<TMode>,
): TMode extends "string" ? TextBuilderWithDefaultNow : TimestampBuilderWithDefaultNow {
	const { name, config } = resolveArgs(a, b);

	if (config?.mode === "string") {
		const builder = (name ? sqlite.text(name) : sqlite.text()) as TextBuilderWithDefaultNow;
		builder.defaultNow = () => builder.$defaultFn(() => new Date().toISOString());
		return builder as TMode extends "string"
			? TextBuilderWithDefaultNow
			: TimestampBuilderWithDefaultNow;
	}

	const builder = (
		name
			? sqlite.integer(name, { mode: "timestamp_ms" })
			: sqlite.integer({ mode: "timestamp_ms" })
	) as TimestampBuilderWithDefaultNow;
	builder.defaultNow = () => builder.$defaultFn(() => new Date());
	return builder as TMode extends "string"
		? TextBuilderWithDefaultNow
		: TimestampBuilderWithDefaultNow;
}

// ============================================================================
// 14. DATE
//     PG's `date` has two modes: "date" (JS Date) and "string" (YYYY-MM-DD).
//     mode:"date" → timestamp integer path; mode:"string" → plain text column.
// ============================================================================
export function date<TMode extends "date" | "string" = "string">(
	a?: string | PgDateConfig<TMode>,
	b?: PgDateConfig<TMode>,
) {
	const { name, config } = resolveArgs(a, b);
	if (config?.mode === "date") {
		return timestamp(name, { mode: "date" });
	}
	return name ? sqlite.text(name) : sqlite.text();
}

// ============================================================================
// 15. TIME
//     SQLite has no native TIME type; store as text (HH:MM:SS).
//     `precision` and `withTimezone` from TimeConfig are silently ignored.
// ============================================================================
export function time(a?: string | TimeConfig, b?: TimeConfig) {
	const { name } = resolveArgs(a, b);
	return name ? sqlite.text(name) : sqlite.text();
}

import {
	type IndexColumn,
	type IndexConfig,
	type SQLiteTable,
	Index,
} from "drizzle-orm/sqlite-core";

type PgIndexMethod =
	| "btree"
	| "hash"
	| "gist"
	| "spgist"
	| "gin"
	| "brin"
	| "hnsw"
	| "ivfflat"
	| (string & {});

export interface PgCompatibleIndexBuilder extends IndexBuilder {
	concurrently(): this;
	with(obj: Record<string, unknown>): this;
}

/**
 * Real SQLite index builder (is(x, IndexBuilder) === true).
 * Used for .on() / .onOnly() so standard indexes still migrate in SQLite.
 */
class AdapterIndexBuilder extends IndexBuilder implements PgCompatibleIndexBuilder {
	concurrently(): this {
		return this;
	}

	with(_obj: Record<string, unknown>): this {
		return this;
	}
}

/**
 * Structural IndexBuilder that does NOT extend IndexBuilder or set entityKind.
 * Type-checks as SQLiteTableExtraConfigValue, but getTableConfig() and
 * drizzle-kit ignore it completely during SQLite migrations.
 */
class NoopIndexBuilder implements PgCompatibleIndexBuilder {
	declare _: { brand: "SQLiteIndexBuilder" };
	config: IndexConfig;

	constructor(name: string, unique: boolean) {
		this.config = { name, columns: [], unique, where: undefined };
	}

	where(_condition: SQL): this {
		return this;
	}

	concurrently(): this {
		return this;
	}

	with(_obj: Record<string, unknown>): this {
		return this;
	}

	build(table: SQLiteTable): Index {
		return new Index(this.config, table);
	}
}

class AdapterIndexBuilderOn extends IndexBuilderOn {
	private readonly _name: string;
	private readonly _unique: boolean;

	constructor(name: string, unique: boolean) {
		super(name, unique);
		this._name = name;
		this._unique = unique;
	}

	override on(...columns: [IndexColumn, ...IndexColumn[]]): PgCompatibleIndexBuilder {
		return new AdapterIndexBuilder(this._name, columns, this._unique);
	}

	onOnly(...columns: [IndexColumn, ...IndexColumn[]]): PgCompatibleIndexBuilder {
		return this.on(...columns);
	}

	using(
		_method: PgIndexMethod,
		..._columns: [IndexColumn, ...IndexColumn[]]
	): PgCompatibleIndexBuilder {
		return new NoopIndexBuilder(this._name, this._unique);
	}
}

export function index(name: string): AdapterIndexBuilderOn {
	return new AdapterIndexBuilderOn(name, false);
}

export function uniqueIndex(name: string): AdapterIndexBuilderOn {
	return new AdapterIndexBuilderOn(name, true);
}

import { type Static, getSchemaValidator, t } from "elysia";

export const latitudeSchema = t.Number({ minimum: -90, maximum: 90 });
export const longitudeSchema = t.Number({ minimum: -180, maximum: 180 });
export const coordinatesSchema = t.Tuple([longitudeSchema, latitudeSchema]);
export type Coordinates = Static<typeof coordinatesSchema>;

const validateCoordinates = getSchemaValidator(coordinatesSchema);

export function parseCoordinate(value: unknown): Coordinates {
	return validateCoordinates.parse(value);
}

export type TstzRange = {
	start: Date;
	end: Date;
};

export function assertValidRange(val: TstzRange): { startISO: string; endISO: string } {
	const startMs = val.start?.getTime();
	const endMs = val.end?.getTime();

	if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
		throw new Error("Invalid Date in TstzRange");
	}
	if (startMs >= endMs) {
		throw new Error(
			`Invalid TstzRange: start (${val.start.toISOString()}) must be before end (${val.end.toISOString()})`,
		);
	}

	return {
		startISO: val.start.toISOString(),
		endISO: val.end.toISOString(),
	};
}

export function cleanSearchQuery(query?: string): string | undefined {
	const cleaned = query?.trim().toLowerCase().replace(/\s+/g, " ");
	if (!cleaned) return undefined;
	return `%${cleaned}%`;
}

import { sql } from "drizzle-orm";
import { type AnySQLiteColumn, customType } from "drizzle-orm/sqlite-core";

export const jsonArray = customType<{ data: string[]; driverData: string }>({
	dataType: () => "text",
	toDriver: (value) => JSON.stringify(value),
	fromDriver: (value) => (value ? (JSON.parse(value) as string[]) : []),
});

export const tstzrange = customType<{ data: TstzRange; driverData: string }>({
	dataType: () => "text",
	toDriver: (val) => {
		const { startISO, endISO } = assertValidRange(val);
		return JSON.stringify([startISO, endISO]);
	},
	fromDriver: (val) => {
		const parsed: unknown = JSON.parse(val);
		if (
			!Array.isArray(parsed) ||
			parsed.length !== 2 ||
			typeof parsed[0] !== "string" ||
			typeof parsed[1] !== "string"
		) {
			throw new Error(`Malformed SQLite tstzrange JSON: ${val}`);
		}

		const start = new Date(parsed[0]);
		const end = new Date(parsed[1]);
		if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
			throw new Error(`Unparseable date in SQLite tstzrange: ${val}`);
		}
		return { start, end };
	},
});

export type AnyTableColumn = AnySQLiteColumn;

export const geometry = customType<{ data: Coordinates; driverData: string }>({
	dataType: () => "text",
	toDriver: (val) => JSON.stringify(parseCoordinate(val)),
	fromDriver: (val) => parseCoordinate(JSON.parse(val)),
});

export const pointGeometry = customType<{ data: { x: number; y: number }; driverData: string }>({
	dataType: () => "text",
	toDriver: (val) => JSON.stringify([val.x, val.y]),
	fromDriver: (val) => {
		const parsed = JSON.parse(val) as [number, number] | { x: number; y: number };
		if (Array.isArray(parsed)) {
			return { x: Number(parsed[0]), y: Number(parsed[1]) };
		}
		return { x: Number(parsed.x), y: Number(parsed.y) };
	},
});

export const multiPolygonGeometry = customType<{
	data: GeoJsonMultiPolygon;
	driverData: string;
}>({
	dataType: () => "text",
	toDriver: (val) => JSON.stringify(val),
	fromDriver: (val) => JSON.parse(val) as GeoJsonMultiPolygon,
});

export const tsvector = customType<{ data: string }>({
	dataType: () => "text",
});

export function ticketNumberColumn(name: string) {
	return integer(name)
		.notNull()
		.$defaultFn(() => 0);
}

export function ticketCodeColumn(name: string) {
	return sqlite
		.text(name, { length: 20 })
		.generatedAlwaysAs((): SQL => sql`'TS-' || CAST(ticket_number AS TEXT)`, { mode: "stored" })
		.notNull();
}

export function coalesceUuidSql(column: AnySQLiteColumn): SQL {
	return sql`COALESCE(${column}, '00000000-0000-0000-0000-000000000000')`;
}

export const tstzRangeSql = {
	lowerRaw: (columnName: string): SQL => sql`json_extract(${sql.raw(columnName)}, '$[0]')`,

	upperRaw: (columnName: string): SQL => sql`json_extract(${sql.raw(columnName)}, '$[1]')`,

	durationDaysRaw: (columnName: string): SQL =>
		sql`CAST(julianday(json_extract(${sql.raw(columnName)}, '$[1]')) - julianday(json_extract(${sql.raw(columnName)}, '$[0]')) AS INTEGER)`,

	validBoundsCheck: (columnName: string): SQL => {
		const col = sql.raw(columnName);
		return sql`(
      json_valid(${col})
      AND json_type(${col}) = 'array'
      AND json_array_length(${col}) = 2
      AND json_type(${col}, '$[0]') = 'text'
      AND json_type(${col}, '$[1]') = 'text'
      AND json_extract(${col}, '$[0]') < json_extract(${col}, '$[1]')
    )`;
	},

	/** Half-open [start, end) containment: start <= date < end */
	contains: (column: AnySQLiteColumn, date: Date): SQL => {
		const iso = date.toISOString();
		return sql`(json_extract(${column}, '$[0]') <= ${iso} AND ${iso} < json_extract(${column}, '$[1]'))`;
	},

	/** Half-open [A, B) overlaps [C, D) iff A < D AND C < B */
	overlaps: (column: AnySQLiteColumn, start: Date, end: Date): SQL => {
		const startIso = start.toISOString();
		const endIso = end.toISOString();
		return sql`(json_extract(${column}, '$[0]') < ${endIso} AND ${startIso} < json_extract(${column}, '$[1]'))`;
	},
};

export const geometrySql = {
	withinMeters: (column: AnySQLiteColumn, [lon, lat]: Coordinates, radiusMeters: number): SQL =>
		sql`(
      6371000 * acos(
        min(1.0, max(-1.0,
          cos(radians(${lat})) * cos(radians(json_extract(${column}, '$[1]')))
          * cos(radians(json_extract(${column}, '$[0]')) - radians(${lon}))
          + sin(radians(${lat})) * sin(radians(json_extract(${column}, '$[1]')))
        ))
      )
    ) <= ${radiusMeters}`,
	distanceMeters: (column: AnySQLiteColumn, [lon, lat]: Coordinates): SQL<number> =>
		sql<number>`(
      6371000 * acos(
        min(1.0, max(-1.0,
          cos(radians(${lat})) * cos(radians(json_extract(${column}, '$[1]')))
          * cos(radians(json_extract(${column}, '$[0]')) - radians(${lon}))
          + sin(radians(${lat})) * sin(radians(json_extract(${column}, '$[1]')))
        ))
      )
    )`,
	coversPoint: (_column: AnySQLiteColumn, _coords: Coordinates): SQL => sql`1 = 1`,
};

export const csvSql = {
	contains: (column: AnySQLiteColumn, value: string): SQL =>
		sql`EXISTS (SELECT 1 FROM json_each(${column}) WHERE ${sql.raw("json_each.value")} = ${value})`,
};

export function cleanIlike(column: AnySQLiteColumn, query?: string): SQL | undefined {
	const pattern = cleanSearchQuery(query);
	if (!pattern) return undefined;
	return sql`lower(${column}) LIKE ${pattern}`;
}

export const isSqlite = true;
export const isPg = false;

export const timeStampColumns = {
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
} as const;

export function createLikeableEntityColumns() {
	return {
		id: uuid("id").primaryKey().defaultRandom().notNull(),
		totalLikes: integer("total_likes").default(0).notNull(),
		isDeleted: boolean("is_deleted").notNull().default(false),
		deleteReason: text("delete_reason"),
	};
}

export type LikeableTableConfig = {
	getEntityId: () => AnySQLiteColumn;
	userRef: () => AnySQLiteColumn;
};

export function createLikesTableColumns({ getEntityId, userRef }: LikeableTableConfig) {
	return {
		entityId: uuid("entity_id").notNull().references(getEntityId, { onDelete: "cascade" }),
		userId: text("user_id").notNull().references(userRef, { onDelete: "cascade" }),
	};
}

export const searchableEntityColumns = {
	searchTags: jsonArray("search_tags").$type<string[]>().default([]).notNull(),
};

type BuiltColumns<T extends Record<string, any>> = {
	[K in keyof T]: sqlite.SQLiteColumn<any>;
};

//  Checks that it's a PgTable AND has the required columns on it
export type LikeableEntityTable = sqlite.SQLiteTableWithColumns<any> &
	BuiltColumns<ReturnType<typeof createLikeableEntityColumns>>;

export type LikesJunctionTable = sqlite.SQLiteTableWithColumns<any> &
	BuiltColumns<ReturnType<typeof createLikesTableColumns>>;

export type LikeablePair<
	TEntity extends LikeableEntityTable = LikeableEntityTable,
	TLikes extends LikesJunctionTable = LikesJunctionTable,
> = {
	entity: TEntity;
	likesTable: TLikes;
};

export type SearchableEntityTable = sqlite.SQLiteTableWithColumns<any> &
	BuiltColumns<typeof searchableEntityColumns>;

export function getLikeCountSql({ entity, likesTable }: LikeablePair): SQL<number> {
	return sql<number>`(
      SELECT CAST(count(*) AS INTEGER)
      FROM ${likesTable}
      WHERE ${likesTable.entityId} = ${entity.id}
    )`;
}

export function getLikeCountSubquery(pair: LikeablePair): SQL.Aliased<number> {
	return getLikeCountSql(pair).as("likes_count");
}

export function getIsLikedSubquery(
	{ entity, likesTable }: LikeablePair,
	userId?: string,
): SQL.Aliased<boolean> {
	if (!userId) {
		return sql<boolean>`false`.mapWith(Boolean).as("is_liked");
	}

	return sql<boolean>`(
    SELECT EXISTS (
      SELECT 1
      FROM ${likesTable}
      WHERE ${likesTable.entityId} = ${entity.id}
        AND ${likesTable.userId} = ${userId}
    )
  )`
		.mapWith(Boolean)
		.as("is_liked");
}

export type ToggleLikeResponse = {
	isLiked: boolean;
	newLikeCount: number;
};

export type AnySQLiteDB = sqlite.BaseSQLiteDatabase<"sync" | "async", any, any>;

export async function toggleEntityLike(
	db: AnySQLiteDB,
	{ entity, likesTable }: LikeablePair,
	id: string,
	userId: string,
): Promise<ToggleLikeResponse | undefined> {
	return await db.transaction(async (tx) => {
		// Check existence & soft-delete first so behavior matches toggleLikePg
		const [existing] = await tx
			.select({ id: entity.id })
			.from(entity)
			.where(and(eq(entity.id, id), eq(entity.isDeleted, false)))
			.limit(1);

		// console.error(`Existing check result (Sqlite) for id (${id}):`, existing); // Debugging line
		if (!existing) return undefined;

		const deleted = await tx
			.delete(likesTable)
			.where(and(eq(likesTable.entityId, id), eq(likesTable.userId, userId)))
			.returning({ entityId: likesTable.entityId });

		let isLiked = false;

		if (deleted.length === 0) {
			await tx.insert(likesTable).values({ entityId: id, userId }).onConflictDoNothing();
			isLiked = true;
		}

		const newCount = await tx.$count(likesTable, eq(likesTable.entityId, id));
		await tx.update(entity).set({ totalLikes: newCount }).where(eq(entity.id, id));

		return {
			isLiked,
			newLikeCount: newCount,
		};
	});
}

export type ExtraLikesFields = {
	isLiked: SQL.Aliased<boolean>;
	totalLikes: SQL.Aliased<number>;
};

export function getExtraLikesFields(pair: LikeablePair, userId?: string): ExtraLikesFields {
	return {
		isLiked: getIsLikedSubquery(pair, userId),
		totalLikes: getLikeCountSubquery(pair),
	};
}
