import type { DocumentDecoration } from "elysia";

type OpenApiRouteDetails = DocumentDecoration & {
	summary: string;
};

interface RouteModuleDetails {
	forInsert: OpenApiRouteDetails;
	forUpdate: OpenApiRouteDetails;

	forSearch: OpenApiRouteDetails;
	forSelectById: OpenApiRouteDetails;

	forDelete: OpenApiRouteDetails;

	forRoutes: OpenApiRouteDetails;
}

// capitalizes the first word only
function capitalize(str: string): string {
	return str.charAt(0).toUpperCase() + str.slice(1);
}

export function getDetails(forModule: string, tags?: string[]): RouteModuleDetails {
	const moduleName = capitalize(forModule);

	const mainTags = tags != undefined ? [...tags] : [];
	mainTags.push(`${moduleName}`);

	const selectAllTags = [...mainTags];
	const insertTags = [...mainTags];
	const updateTags = [...mainTags];
	const deleteTags = [...mainTags];
	const selectByIdTags = [...mainTags];
	const getSyncMetaForIdTags = [...mainTags];
	const getSyncMetaForAllTags = [...mainTags];

	return {
		forDelete: {
			summary: `Delete ${moduleName}`,
			description: `Deletes an existing ${moduleName} item from the database (requires authentication).`,
			tags: deleteTags,
			operationId: `delete${moduleName}`,
		},

		forInsert: {
			summary: `Create new ${moduleName}`,
			description: `Creates a new ${moduleName} entry (item must not already exist in the server database).`,
			tags: insertTags,
			operationId: `insert${moduleName}`,
		},

		forSearch: {
			summary: `Search ${moduleName}`,
			description: `Applies the provided filters to the database and returns a paginated list of matching ${moduleName} items with pagination metadata.`,
			tags: selectAllTags,
			operationId: `search${moduleName}`,
		},

		forSelectById: {
			summary: `Get ${moduleName} by ID`,
			description: `Retrieves a single ${moduleName} item by its unique identifier (returns a 404 error if not found).`,
			tags: selectByIdTags,
			operationId: `get${moduleName}ById`,
		},

		forUpdate: {
			summary: `Update existing ${moduleName}`,
			description: `Updates an existing ${moduleName} item (item must exist in the database or a 404 error is thrown).`,
			tags: updateTags,
			operationId: `update${moduleName}`,
		},

		forRoutes: {
			summary: `${moduleName} Related Routes`,
			description: `Routes for managing ${moduleName}, including CRUD operations and backend synchronization.`,
			tags: mainTags,
			operationId: `${moduleName}Routes`,
		},
	};
}
