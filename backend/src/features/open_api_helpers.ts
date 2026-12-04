import { type DocumentDecoration } from "elysia";

type OpenApiRouteDetails = DocumentDecoration & {
	summary: string;
};

interface RouteModuleDetails {
	forSelectAll: OpenApiRouteDetails;
	forInsert: OpenApiRouteDetails;
	forUpdate: OpenApiRouteDetails;
	forDelete: OpenApiRouteDetails;

	forSingleSelect: OpenApiRouteDetails; // only for applyable services
	forCrud: OpenApiRouteDetails;

	forToggleLike: OpenApiRouteDetails; // only for likeable services

	forAdminDelete: OpenApiRouteDetails;
	forSelfSelect: OpenApiRouteDetails; // only for applyable services
	forApplicationReview: OpenApiRouteDetails; // only for applyable services

	forAdminSelect?: OpenApiRouteDetails; // only for applyable services
	forFeatured?: OpenApiRouteDetails;
}

// capitalizes the first word only
function capitalize(str: string): string {
	return str.charAt(0).toUpperCase() + str.slice(1);
}

export function getDetails(forModule: string, tags?: string[]): RouteModuleDetails {
	const moduleName = capitalize(forModule);

	const mainTags = tags != undefined ? [...tags] : [];
	mainTags.push(`${moduleName} Releted routes`);

	const selectAllTags = [...mainTags];
	const insertTags = [...mainTags];
	const updateTags = [...mainTags];
	const deleteTags = [...mainTags];
	const adminDeleteTags = [...mainTags];
	const featuredTags = [...mainTags];

	return {
		forDelete: {
			description: `Deletes the existing item from ${moduleName}, (Needs to be logged in)`,
			summary: `Delete ${moduleName}`,
			tags: deleteTags,
			operationId: `delete${moduleName}`,
		},

		forInsert: {
			summary: `Create new ${moduleName}`,
			description: `Creates a new entry for ${moduleName}, (Item must not exist before)`,
			tags: insertTags,
			operationId: `insert${moduleName}`,
		},
		forSingleSelect: {
			summary: `Get details of ${moduleName}`,
			description: `Returns the details of a single ${moduleName} item, it is concrete and includes all its releted fields from the database in single call`,
			tags: mainTags,
			operationId: `get${moduleName}Details`,
		},

		forSelectAll: {
			summary: `Select all ${moduleName}`,
			description: `Returns the list of each ${moduleName} item, it is not concrete and includes just small basic fields of each item`,
			tags: selectAllTags,
			operationId: `search${moduleName}`,
		},
		forUpdate: {
			summary: `Update existing ${moduleName}`,
			description: `Updates the existing ${moduleName} item, (Item must exist in the db)`,
			tags: updateTags,
			operationId: `update${moduleName}`,
		},

		forCrud: {
			tags: mainTags,
			description: `Routes for managing ${moduleName}, including CRUD operations and synchronization with the backend.`,
			summary: `${moduleName} releted Routes`,
		},

		forAdminDelete: {
			summary: `Admin delete ${moduleName}`,
			description: `Deletes the existing item from ${moduleName} by admin, (Needs to be logged in as admin)`,
			tags: adminDeleteTags,
			operationId: `adminDelete${moduleName}`,
		},
		forToggleLike: {
			summary: `Toggle like for ${moduleName}`,
			description: `Toggles the like status for the ${moduleName} item, (Needs to be logged in)`,
			tags: mainTags,
			operationId: `toggle${moduleName}Like`,
		},

		forSelfSelect: {
			summary: `Select self ${moduleName}`,
			description: `Returns the details of the logged-in user's ${moduleName} item, (Needs to be logged in)`,
			tags: mainTags,
			operationId: `selfSelect${moduleName}`,
		},

		forApplicationReview: {
			summary: `Review ${moduleName} application`,
			description: `Allows admin to review the ${moduleName} application, (Needs to be logged in as admin)`,
			tags: mainTags,
			operationId: `review${moduleName}Application`,
		},
		forAdminSelect: {
			summary: `Admin select ${moduleName}`,
			description: `Returns the deep details of a specific ${moduleName} item for admin to review and either approve or reject, (Needs admin privilages)`,
			tags: mainTags,
			operationId: `adminSelect${moduleName}`,
		},
		forFeatured: {
			summary: `Get Featured ${moduleName}`,
			description: `Returns the list of featured ${moduleName} items`,
			tags: featuredTags,
			operationId: `getFeatured${moduleName}`,
		},
	};
}
