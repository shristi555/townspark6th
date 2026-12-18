export * from "drizzle-orm/pg-core";

import { type SQL, ilike, sql } from "drizzle-orm";
import {
	type AnyPgColumn,
	type PgTableWithColumns,
	bigint,
	boolean,
	customType,
	geometry as pgGeometry,
	integer,
	PgColumn,
	PgDatabase,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import {
	type GeoJsonMultiPolygon,
	multiPolygonToEwkt,
	parsePostgisMultiPolygon,
} from "@database/bridge/geo_utils";

export type AnyTableColumn = AnyPgColumn;
export {
	type GeoJsonMultiPolygon,
	type GeoJsonPosition,
	boundingBoxDelta,
	haversineDistanceMeters,
	pointInMultiPolygon,
} from "@database/bridge/geo_utils";

// if this core file is in use then it is auto false
export const isSqlite = false;
export const isPg = true;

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

export const jsonArray = customType<{
	data: string[];
	driverData: string;
}>({
	dataType: () => "jsonb",
	toDriver: (value) => JSON.stringify(value),
	fromDriver: (value: string | string[]) =>
		typeof value === "string" ? (JSON.parse(value) as string[]) : value,
});

export const tstzrange = customType<{ data: TstzRange; driverData: string }>({
	dataType: () => "tstzrange",
	toDriver: (val) => {
		const { startISO, endISO } = assertValidRange(val);
		return `["${startISO}","${endISO}")`;
	},
	fromDriver: (val) => {
		if (typeof val !== "string" || val === "empty") {
			throw new Error(`Invalid PG tstzrange value from DB: ${String(val)}`);
		}

		const inner = val.slice(1, -1).replace(/"/g, "");
		const [startStr, endStr] = inner.split(",");
		if (!startStr || !endStr) {
			throw new Error(`Infinite or missing bounds in PG tstzrange: ${val}`);
		}

		const start = new Date(startStr.trim());
		const end = new Date(endStr.trim());
		if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
			throw new Error(`Unparseable date in PG tstzrange: ${val}`);
		}
		return { start, end };
	},
});

export const tstzRangeSql = {
	lowerRaw: (columnName: string): SQL => sql`lower(${sql.raw(columnName)})`,
	upperRaw: (columnName: string): SQL => sql`upper(${sql.raw(columnName)})`,

	durationDaysRaw: (columnName: string): SQL =>
		sql`EXTRACT(DAY FROM (upper(${sql.raw(columnName)}) - lower(${sql.raw(columnName)})))::integer`,

	validBoundsCheck: (columnName: string): SQL => {
		const col = sql.raw(columnName);
		return sql`NOT isempty(${col}) AND NOT lower_inf(${col}) AND NOT upper_inf(${col})`;
	},

	contains: (column: AnyPgColumn, date: Date): SQL => {
		const iso = date.toISOString();
		return sql`${column} @> ${iso}::timestamptz`;
	},

	overlaps: (column: AnyPgColumn, start: Date, end: Date): SQL => {
		const startIso = start.toISOString();
		const endIso = end.toISOString();
		return sql`${column} && tstzrange(${startIso}::timestamptz, ${endIso}::timestamptz, '[)')`;
	},
};

export function pointGeometry(name: string) {
	return pgGeometry(name, { type: "point", mode: "xy", srid: 4326 });
}

export const multiPolygonGeometry = customType<{
	data: GeoJsonMultiPolygon;
	driverData: string;
}>({
	dataType: () => "geometry(MultiPolygon, 4326)",
	toDriver: (val) => multiPolygonToEwkt(val, 4326),
	fromDriver: (val) => parsePostgisMultiPolygon(val),
});

export const tsvector = customType<{ data: string }>({
	dataType: () => "tsvector",
});

export function ticketNumberColumn(name: string) {
	return bigint(name, { mode: "number" }).generatedByDefaultAsIdentity({ startWith: 1001 }).notNull();
}

export function ticketCodeColumn(name: string) {
	return varchar(name, { length: 20 })
		.generatedAlwaysAs((): SQL => sql`'TS-' || CAST(ticket_number AS TEXT)`)
		.notNull();
}

export function coalesceUuidSql(column: AnyPgColumn): SQL {
	return sql`COALESCE(${column}, '00000000-0000-0000-0000-000000000000'::uuid)`;
}

export const geometrySql = {
	withinMeters: (column: AnyPgColumn, [lon, lat]: Coordinates, radiusMeters: number): SQL =>
		sql`ST_DWithin(${column}::geography, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography, ${radiusMeters})`,
	distanceMeters: (column: AnyPgColumn, [lon, lat]: Coordinates): SQL<number> =>
		sql<number>`ST_Distance(${column}::geography, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography)`,
	coversPoint: (column: AnyPgColumn, [lon, lat]: Coordinates): SQL =>
		sql`ST_Covers(${column}, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326))`,
};

export const csvSql = {
	contains: (column: AnyPgColumn, value: string): SQL => {
		const payload = JSON.stringify([value]);
		return sql`${column} @> ${payload}::jsonb`;
	},
};

export function cleanIlike(column: AnyPgColumn, query?: string): SQL | undefined {
	const pattern = cleanSearchQuery(query);
	if (!pattern) return undefined;
	return ilike(column, pattern);
}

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
	getEntityId: () => AnyPgColumn;
	userRef: () => AnyPgColumn;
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

// Helper to convert column builders into built PgColumn shapes
type BuiltColumns<T extends Record<string, any>> = {
	[K in keyof T]: PgColumn<any>;
};

export type LikeableEntityTable = PgTableWithColumns<{
	name: string;
	schema: string | undefined;
	columns: BuiltColumns<ReturnType<typeof createLikeableEntityColumns>>;
	dialect: "pg";
}>;

export type LikesJunctionTable = PgTableWithColumns<{
	name: string;
	schema: string | undefined;
	columns: BuiltColumns<ReturnType<typeof createLikesTableColumns>>;
	dialect: "pg";
}>;

export type LikeablePair<
	TEntity extends LikeableEntityTable = LikeableEntityTable,
	TLikes extends LikesJunctionTable = LikesJunctionTable,
> = {
	entity: TEntity;
	likesTable: TLikes;
};

export type SearchableEntityTable = PgTableWithColumns<{
	name: string;
	schema: string | undefined;
	columns: BuiltColumns<typeof searchableEntityColumns>;
	dialect: "pg";
}>;

export type ToggleLikeResponse = {
	isLiked: boolean;
	newLikeCount: number;
};

export function getLikeCountSql({ entity, likesTable }: LikeablePair): SQL<number> {
	return sql<number>`(
      SELECT count(*)::int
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

export function toggleLikeSql(
	{ entity, likesTable }: LikeablePair,
	id: string,
	userId: string,
): SQL {
	const idCol = sql.identifier(entity.id.name);
	const isDeletedCol = sql.identifier(entity.isDeleted.name);
	const totalLikesCol = sql.identifier(entity.totalLikes.name);
	const entityIdCol = sql.identifier(likesTable.entityId.name);
	const userIdCol = sql.identifier(likesTable.userId.name);

	return sql`
    WITH
      item_exists AS (
        SELECT 1
        FROM ${entity}
        WHERE ${idCol} = ${id}
          AND ${isDeletedCol} = false
      ),
      deleted AS (
        DELETE FROM ${likesTable}
        WHERE ${entityIdCol} = ${id}
          AND ${userIdCol} = ${userId}
          AND EXISTS (SELECT 1 FROM item_exists)
        RETURNING 1
      ),
      inserted AS (
        INSERT INTO ${likesTable} (${entityIdCol}, ${userIdCol})
        SELECT ${id}, ${userId}
        WHERE EXISTS (SELECT 1 FROM item_exists)
          AND NOT EXISTS (SELECT 1 FROM deleted)
        ON CONFLICT (${entityIdCol}, ${userIdCol}) DO NOTHING
        RETURNING 1
      ),
      updated_entity AS (
        UPDATE ${entity}
        SET ${totalLikesCol} = GREATEST(
          0,
          ${totalLikesCol}
            + (SELECT count(*)::int FROM inserted)
            - (SELECT count(*)::int FROM deleted)
        )
        WHERE ${idCol} = ${id}
          AND ${isDeletedCol} = false
        RETURNING ${totalLikesCol}
      )
    SELECT
      EXISTS (SELECT 1 FROM item_exists) AS "itemExists",
      NOT EXISTS (SELECT 1 FROM deleted) AS "isLiked",
      COALESCE((SELECT ${totalLikesCol} FROM updated_entity), 0) AS "newLikeCount"
  `;
}

export type AnyPgDb = PgDatabase<any, any>;

export async function toggleEntityLike(
	db: AnyPgDb,
	pair: LikeablePair,
	id: string,
	userId: string,
): Promise<ToggleLikeResponse | undefined> {
	const rawSql = toggleLikeSql(pair, id, userId);
	const result = await db.execute<{
		itemExists: boolean;
		isLiked: boolean;
		newLikeCount: number;
	}>(rawSql);

	const row = result[0];
	if (!row?.itemExists) return undefined;

	return {
		isLiked: Boolean(row.isLiked),
		newLikeCount: Number(row.newLikeCount),
	};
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
