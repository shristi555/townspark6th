import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { adminOnlyProtection } from "@/route-macros/auth-macro";

import { LocationModels } from "./models";
import { LocationsService } from "./service";

const municipalityPublicRoutes = new Elysia({ name: "municipalities-public-routes" })
	.use(globalErrorHandler)
	.use(LocationModels)
	.get(
		"/",
		async ({ query, status }) => {
			const result = await LocationsService.listMunicipalities(query);
			return status(200, result);
		},
		{
			query: "MunicipalityQuery",
			response: { 200: "MunicipalityListResponse" },
			detail: {
				summary: "List municipalities",
				description: "Returns paginated municipalities for locality selectors and admin filtering.",
			},
		},
	)
	.get(
		"/:idOrSlug",
		async ({ params, status }) => {
			const result = await LocationsService.getMunicipalityByIdOrSlug(params.idOrSlug);
			return status(200, result);
		},
		{
			params: "LocationIdOrSlugParams",
			response: { 200: "MunicipalityWithWards" },
			detail: {
				summary: "Get municipality by ID or slug",
				description: "Returns a municipality with its active administrative wards.",
			},
		},
	);

const municipalityAdminRoutes = new Elysia({ name: "municipalities-admin-routes" })
	.use(globalErrorHandler)
	.use(LocationModels)
	.use(adminOnlyProtection)
	.post(
		"/",
		async ({ body, status }) => {
			const result = await LocationsService.createMunicipality(body);
			return status(201, result);
		},
		{
			body: "CreateMunicipalityBody",
			response: { 201: "Municipality" },
			detail: {
				summary: "Create municipality (Admin)",
				description: "Creates a new municipal jurisdiction.",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, body, status }) => {
			const result = await LocationsService.updateMunicipality(params.id, body);
			return status(200, result);
		},
		{
			params: "LocationIdParams",
			body: "UpdateMunicipalityBody",
			response: { 200: "Municipality" },
			detail: {
				summary: "Update municipality (Admin)",
				description: "Updates an existing municipality record.",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, status }) => {
			const result = await LocationsService.deleteMunicipality(params.id);
			return status(200, result);
		},
		{
			params: "LocationIdParams",
			response: { 200: "LocationDeleteResponse" },
			detail: {
				summary: "Delete municipality (Admin)",
				description: "Deletes a municipality if no civic issues reference it.",
			},
		},
	);

export const MunicipalitiesRoutesController = new Elysia({
	name: "municipalities-routes",
	prefix: "/municipalities",
	tags: ["Municipalities"],
})
	.use(municipalityPublicRoutes)
	.use(municipalityAdminRoutes);

const wardPublicRoutes = new Elysia({ name: "wards-public-routes" })
	.use(globalErrorHandler)
	.use(LocationModels)
	.get(
		"/",
		async ({ query, status }) => {
			const result = await LocationsService.listWards(query);
			return status(200, result);
		},
		{
			query: "WardQuery",
			response: { 200: "WardListResponse" },
			detail: {
				summary: "List wards",
				description: "Returns paginated wards, optionally filtered by municipality.",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, status }) => {
			const result = await LocationsService.getWardById(params.id);
			return status(200, result);
		},
		{
			params: "LocationIdParams",
			response: { 200: "WardDetail" },
			detail: {
				summary: "Get ward by ID",
				description: "Returns ward details enriched with its parent municipality summary.",
			},
		},
	);

const wardAdminRoutes = new Elysia({ name: "wards-admin-routes" })
	.use(globalErrorHandler)
	.use(LocationModels)
	.use(adminOnlyProtection)
	.post(
		"/",
		async ({ body, status }) => {
			const result = await LocationsService.createWard(body);
			return status(201, result);
		},
		{
			body: "CreateWardBody",
			response: { 201: "Ward" },
			detail: {
				summary: "Create ward (Admin)",
				description: "Creates a new ward inside an existing municipality.",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, body, status }) => {
			const result = await LocationsService.updateWard(params.id, body);
			return status(200, result);
		},
		{
			params: "LocationIdParams",
			body: "UpdateWardBody",
			response: { 200: "Ward" },
			detail: {
				summary: "Update ward (Admin)",
				description: "Updates an existing ward record.",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, status }) => {
			const result = await LocationsService.deleteWard(params.id);
			return status(200, result);
		},
		{
			params: "LocationIdParams",
			response: { 200: "LocationDeleteResponse" },
			detail: {
				summary: "Delete ward (Admin)",
				description: "Deletes a ward if no civic issues reference it.",
			},
		},
	);

export const WardsRoutesController = new Elysia({
	name: "wards-routes",
	prefix: "/wards",
	tags: ["Wards"],
})
	.use(wardPublicRoutes)
	.use(wardAdminRoutes);

export const LocationsRoutesController = new Elysia({
	name: "locations-routes",
	prefix: "/locations",
	tags: ["Locations"],
})
	.use(globalErrorHandler)
	.use(LocationModels)
	.get(
		"/resolve",
		async ({ query, status }) => {
			const result = await LocationsService.resolveLocation(query);
			return status(200, result);
		},
		{
			query: "ResolveLocationQuery",
			response: { 200: "ResolvedLocationResponse" },
			detail: {
				summary: "Resolve GPS coordinates to municipality and ward",
				description:
					"Checks administrative boundary polygons first and falls back to the nearest active municipality/ward centroid.",
			},
		},
	);
