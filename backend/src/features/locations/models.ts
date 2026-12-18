import {
	createMunicipalityBodySchema,
	createWardBodySchema,
	municipalityListResponseSchema,
	municipalityQuerySchema,
	municipalitySchema,
	municipalityWithWardsSchema,
	resolvedLocationResponseSchema,
	resolveLocationQuerySchema,
	updateMunicipalityBodySchema,
	updateWardBodySchema,
	wardDetailSchema,
	wardListResponseSchema,
	wardQuerySchema,
	wardSchema,
} from "@database/typebox_types/location_model";
import { deleteResponseSchema, idParamsSchema } from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const idOrSlugParamsSchema = t.Object({
	idOrSlug: t.String({
		minLength: 1,
		maxLength: 80,
		description: "UUID or slug identifier of the municipality",
		examples: ["lalitpur", "550e8400-e29b-41d4-a716-446655440000"],
	}),
});

export const LocationModels = new Elysia({ name: "location-models" })
	.model("Municipality", municipalitySchema)
	.model("MunicipalityWithWards", municipalityWithWardsSchema)
	.model("MunicipalityListResponse", municipalityListResponseSchema)
	.model("MunicipalityQuery", municipalityQuerySchema)
	.model("CreateMunicipalityBody", createMunicipalityBodySchema)
	.model("UpdateMunicipalityBody", updateMunicipalityBodySchema)
	.model("Ward", wardSchema)
	.model("WardDetail", wardDetailSchema)
	.model("WardListResponse", wardListResponseSchema)
	.model("WardQuery", wardQuerySchema)
	.model("CreateWardBody", createWardBodySchema)
	.model("UpdateWardBody", updateWardBodySchema)
	.model("ResolveLocationQuery", resolveLocationQuerySchema)
	.model("ResolvedLocationResponse", resolvedLocationResponseSchema)
	.model("LocationIdParams", idParamsSchema)
	.model("LocationIdOrSlugParams", idOrSlugParamsSchema)
	.model("LocationDeleteResponse", deleteResponseSchema);
