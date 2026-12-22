import { type DocumentDecoration } from "elysia";

type OpenApiRouteDetails = DocumentDecoration & {
	summary: string;
};

interface RouteModuleDetails {
	forSearch: OpenApiRouteDetails;
	forInsert: OpenApiRouteDetails;
	forUpdate: OpenApiRouteDetails;
	forDelete: OpenApiRouteDetails;

	forSelectById: OpenApiRouteDetails; // only for applyable services
	forCrud: OpenApiRouteDetails;

	forSelectBySlug: OpenApiRouteDetails; // only for applyable services

	forToggleLike: OpenApiRouteDetails; // only for likeable services

	forAdminDelete: OpenApiRouteDetails;
	forSelfSelect: OpenApiRouteDetails; // only for applyable services
	forApplicationReview: OpenApiRouteDetails; // only for applyable services

	forApplicationApprove: OpenApiRouteDetails; // only for applyable services
	forApplicationReject: OpenApiRouteDetails; // only for applyable services

	forApplicationSuspend: OpenApiRouteDetails; // only for applyable services
	forApplicationUnsuspend: OpenApiRouteDetails; // only for applyable services

	forAdminSelect?: OpenApiRouteDetails; // only for applyable services
	forFeatured?: OpenApiRouteDetails;

	forSitemap: OpenApiRouteDetails;

	forSelfSelectAll?: OpenApiRouteDetails; // only for applyable services
	forSelectAllApplication?: OpenApiRouteDetails; // only for applyable services
	forSelectReviewedApplication?: OpenApiRouteDetails; // only for applyable services
	forSelectRejectedApplication?: OpenApiRouteDetails; // only for applyable services
	forSelectPendingApplication?: OpenApiRouteDetails; // only for applyable services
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
		forSelectById: {
			summary: `Get details of ${moduleName}`,
			description: `Returns the details of a single ${moduleName} item by its id, it is concrete and includes all its releted fields from the database in single call`,
			tags: mainTags,
			operationId: `get${moduleName}ById`,
		},

		forSelectBySlug: {
			summary: `Get details of ${moduleName} by slug`,
			description: `Returns the details of a single ${moduleName} item by slug, it is similar to select by id, but it uses slug instead of id`,
			tags: mainTags,
			operationId: `get${moduleName}BySlug`,
		},

		forSearch: {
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
		forSitemap: {
			summary: `Get Sitemap data for ${moduleName}`,
			description: `Returns just the id and updated time for the sitemap for ${moduleName}, it is public and needs no login, and intended for cawlers and bots`,
			tags: mainTags,
			operationId: `get${moduleName}Sitemap`,
		},

		forSelectPendingApplication: {
			summary: `Search pending ${moduleName} applications`,
			description: `Returns the list of pending ${moduleName} applications for admin to review, (Needs admin privilages)`,
			tags: mainTags,
			operationId: `getPending${moduleName}Applications`,
		},
		forSelectReviewedApplication: {
			summary: `Search reviewed ${moduleName} applications`,
			description: `Returns the list of reviewed ${moduleName} applications, this only contains those applications that have been either approved or rejected, (Needs admin privilages)`,
			tags: mainTags,
			operationId: `getReviewed${moduleName}Applications`,
		},
		forSelectRejectedApplication: {
			summary: `Search rejected ${moduleName} applications`,
			description: `Returns the list of rejected ${moduleName} applications, it only contains those applications that have been rejected, (Needs admin privilages)`,
			tags: mainTags,
			operationId: `getRejected${moduleName}Applications`,
		},
		forSelectAllApplication: {
			summary: `Search all ${moduleName} applications`,
			description: `Returns the list of all ${moduleName} applications, it contains all kind of applications including pending, approved and rejected, (Needs admin privilages)`,
			tags: mainTags,
			operationId: `getAll${moduleName}Applications`,
		},
		forSelfSelectAll: {
			summary: `Search all self ${moduleName}`,
			description: `Returns the list of all ${moduleName} applications for the logged-in user, (Needs to be logged in)`,
			tags: mainTags,
			operationId: `selfSelectAll${moduleName}`,
		},

		forApplicationApprove: {
			summary: `Approve ${moduleName} application`,
			description: `Allows admin to approve the ${moduleName} application, (Needs to be logged in as admin)`,
			tags: mainTags,
			operationId: `approve${moduleName}Application`,
		},
		forApplicationReject: {
			summary: `Reject ${moduleName} application`,
			description: `Allows admin to reject the ${moduleName} application, (Needs to be logged in as admin)`,
			tags: mainTags,
			operationId: `reject${moduleName}Application`,
		},
		forApplicationSuspend: {
			summary: `Suspend ${moduleName} application`,
			description: `Allows admin to suspend the ${moduleName} application, (Needs to be logged in as admin)`,
			tags: mainTags,
			operationId: `suspend${moduleName}Application`,
		},
		forApplicationUnsuspend: {
			summary: `Unsuspend ${moduleName} application`,
			description: `Allows admin to unsuspend the ${moduleName} application, (Needs to be logged in as admin)`,
			tags: mainTags,
			operationId: `unsuspend${moduleName}Application`,
		},
	};
}
