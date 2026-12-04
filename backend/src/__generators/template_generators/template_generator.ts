import { FileWriter } from "../file_scanners";
import { capitalize, uncapitalize } from "./validator_utils";
import type { CrudModelNamesMap, TemplateConfig } from "./validators/base";
import { CrudTemplateValidator } from "./validators/crud_validator";

export type OperationType =
	| "Insert"
	| "Update"
	| "SearchFilter"
	| "Select"
	| "SelectAll"
	| "SelfSelect";

export type GeneratedCode = {
	models: string;
	routes: string;
};

export type PluginsConfig = {
	default: string[]; // to be used in all of the routes types.
	onlyLogged: string[]; // to be used in only logged routes.
	onlyAdmin: string[]; // to be used in admin only routes.
	onlyNonLogged: string[]; // to be used in only non-logged routes.
};

export type PluginConfigKeys = keyof PluginsConfig;

export abstract class TemplateGenerator {
	readonly config: TemplateConfig;

	static getControllerName(modelName: string): string {
		return `${capitalize(modelName)}RoutesController`;
	}

	constructor(rawConfig: unknown) {
		const validatedConfig = CrudTemplateValidator.validate(rawConfig);
		this.config = validatedConfig;
	}

	get camelCaseModelName(): string {
		return uncapitalize(this.config.modelName);
	}

	get pascalCaseModelName(): string {
		return capitalize(this.config.modelName);
	}

	get namesConfig() {
		return {
			service: `${this.pascalCaseModelName}Service`,
			elysiaRoutesPrefix: `/${this.config.modelName.toLowerCase()}`,
			elysiaRoutes: `${this.config.modelName.toLocaleLowerCase()}-routes`,
			elysiaModels: `${this.pascalCaseModelName}ServiceModels`,
			elysiaController: `${this.pascalCaseModelName}RoutesController`,
		};
	}

	generateModelNamesToImportFromPath(config: TemplateConfig): string[] {
		const modelNames_ = new Set<string>([
			config.forInsert,
			config.forUpdate,
			config.forSelect,
			config.forSelectAll,
			config.forSelfSelect,
		]);
		return Array.from(modelNames_);
	}

	generateImportStatementsForModelFile(config: TemplateConfig): string {
		const modelNames = this.generateModelNamesToImportFromPath(config).join(", ");

		// we just need elysia nothing else
		const generatedImports = `
    import Elysia from "elysia";
    import { ${modelNames} } from "${config.importPath}";
    import { ${config.forSearchFilter} } from "./search_filters";
  `;
		return generatedImports;
	}

	generateModels(config: TemplateConfig): string {
		const generatedImports = this.generateImportStatementsForModelFile(config);
		const modelNames = this.crudModelNamesMap;
		const generatedModels_: string[] = [];

		Object.keys(modelNames).forEach((key) => {
			const keyName = key as keyof CrudModelNamesMap;
			generatedModels_.push(`.model("${modelNames[keyName]}", ${config[keyName]})`);
		});

		const generatedModels = `
   export const ${this.namesConfig.elysiaModels} = new Elysia()
    ${generatedModels_.join("\n    ")}	
  `;

		const generatedCode = `${generatedImports}\n${generatedModels}`;
		return generatedCode;
	}

	get nonLoggedRoutesPlugins(): string[] {
		const plugins = ["optionalAuthPlugin", this.namesConfig.elysiaModels, "globalErrorHandler"];
		return plugins;
	}

	/**
	 * Returns the model to be used for each of the operation in the curd service
	 */
	get crudModelNamesMap(): CrudModelNamesMap {
		return {
			forInsert: `${this.pascalCaseModelName}Insert`,
			forUpdate: `${this.pascalCaseModelName}Update`,
			forSelect: `${this.pascalCaseModelName}Select`,
			forSelfSelect: `${this.pascalCaseModelName}SelfSelect`,
			forSelectAll: `${this.pascalCaseModelName}Array`,
			forSearchFilter: `${this.pascalCaseModelName}SearchFilter`,
		};
	}

	get pluginsConfig(): PluginsConfig {
		return {
			default: ["globalErrorHandler", this.namesConfig.elysiaModels],
			onlyLogged: ["onlyLoggedProtection"],
			onlyAdmin: ["adminOnlyProtection"],
			onlyNonLogged: ["optionalAuthPlugin"],
		};
	}

	get nonLoggedRoutes(): string {
		const serviceName = this.namesConfig.service;

		const modelsName = this.crudModelNamesMap;

		const template = `
const nonLoggedRoutes = new Elysia()
  ${this.generatePlugins("onlyNonLogged")}
  .get(
    "/",
    async ({ query, user, status }) => {
      const data = await ${serviceName}.selectAll(query, user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forSelectAll,
      query: "${modelsName.forSearchFilter}",
      response: {
        200: "${modelsName.forSelectAll}",
      },
    },
  )
  .get(
    "/:id",
    async ({ params, user, status }) => {
      const data = await ${serviceName}.selectById(params.id, user);

      return status(200, data);
    },
    {
      detail: openApiDetails.forSingleSelect,
      response: {
        200: "${modelsName.forSelect}",
      },
    },
  )
  `;

		const frontendTemplate = `
async function search(searchFilters: ${this.crudModelNamesMap.forSearchFilter} ) {
	const eden = await getEden();

	const result = await eden.${this.config.modelName}.get({
		query: ${modelsName.forSearchFilter},
	});

	return result;
}

async function getByid(id: string) {
	const eden = await getEden();
	const result = await eden
		.${this.config.modelName}({
			id,
		})
		.get();

	return result;
}
  `;

		return template;
	}

	get loggedRoutesPlugins(): string[] {
		const plugins = [
			"onlyLoggedProtection",
			this.namesConfig.elysiaModels,
			"globalErrorHandler",
		];
		return plugins;
	}

	get insertRouteTemplate(): string {
		const modelsName = this.crudModelNamesMap;

		return `
  .post(
    "/",
    async ({ user, body, status }) => {
      const data = await ${this.namesConfig.service}.insert(body, user);
      return status(201, data);
    },
    {
      detail: openApiDetails.forInsert,
      body: "${modelsName.forInsert}",
      response: {
        201: "${modelsName.forSelect}",
      },
      parse: "multipart/form-data",
    },
  )
`;
	}

	get updateRouteTemplate(): string {
		const modelsName = this.crudModelNamesMap;

		return `
  .patch(
    "/:id",
    async ({ params, body, user, status }) => {
      const data = await ${this.namesConfig.service}.update(params.id, body, user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forUpdate,
      body: "${modelsName.forUpdate}",
      response: {
        200: "${modelsName.forSelect}",
      },
      parse: "multipart/form-data",
    },
  )
`;
	}

	get loggedRoutes(): string {
		const modelsName = this.crudModelNamesMap;

		const template = `
const loggedRoutes = new Elysia()
  ${this.generatePlugins("onlyLogged")}
 ${this.insertRouteTemplate}
 ${this.updateRouteTemplate}
 .get(
    "/self",
    async ({ user, status }) => {
      const data = await ${this.namesConfig.service}.selfSelect(user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forSelfSelect,
      response: {
        200: "${modelsName.forSelfSelect}",
      },
    },
  )
  .delete(
    "/:id",
    async ({ params, user, status }) => {
      const data = await ${this.namesConfig.service}.delete(params.id, user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forDelete,
      response: {
        200: "deleteResponse",
      },
    },
  )
  `;
		return template;
	}

	get adminOnlyRoutesPlugins(): string[] {
		const plugins = ["adminOnlyProtection", "globalErrorHandler"];
		return plugins;
	}

	generatePlugins(forItem: PluginConfigKeys): string {
		const pluginSet = new Set<string>([
			...this.pluginsConfig.default,
			...this.pluginsConfig[forItem],
		]);

		const pluginString = pluginSet
			.values()
			.toArray()
			.map((plugin) => `  .use(${plugin})`)
			.join("\n");
		return pluginString;
	}

	get adminRoutes(): string {
		const template = `
const adminOnlyRoutes = new Elysia()
${this.generatePlugins("onlyAdmin")}
.delete(
  "/admin-delete/:id",
  async ({ user, params, status, body }) => {
    const data = await ${this.namesConfig.service}.adminDelete(params.id, user, body.reason);
    return status(200, data);
  },
  {
    detail: openApiDetails.forAdminDelete,
    body: "adminDeleteRequest",
    params: "adminDeleteParams",
    response: {
      200: "deleteResponse",
    },
  },
)
  `;

		return template;
	}

	get routesController(): string {
		const template = `
export const ${this.namesConfig.elysiaController} = new Elysia({
  name: "${this.namesConfig.elysiaRoutes}",
  prefix: "${this.namesConfig.elysiaRoutesPrefix}",
})
  .use(nonLoggedRoutes)
  .use(loggedRoutes)
  .use(adminOnlyRoutes)
`;
		return template;
	}

	generateRoutes(config: TemplateConfig): string {
		const importStatements = `
    import Elysia from "elysia";
        import {
            adminOnlyProtection,
            onlyLoggedProtection,
            optionalAuthPlugin,
        } from "@/route-macros/auth-macro";
		 import { globalErrorHandler } from "@/error_handler";

        import { getDetails } from "../open_api_helpers";
        import { ${this.namesConfig.service} } from "./service";
        import { ${this.namesConfig.elysiaModels} } from "./models";

        const openApiDetails = getDetails("${config.modelName}");
    `;

		const routes = `
${this.nonLoggedRoutes}
${this.loggedRoutes}

${this.adminRoutes}
${this.routesController}
    `;

		return `${importStatements}\n${routes}`;
	}

	generateCode(): GeneratedCode {
		const models = this.generateModels(this.config);
		const routes = this.generateRoutes(this.config);

		return {
			models,
			routes,
		};
	}

	async saveCode(modelsFilePath: string, routesFilePath: string): Promise<void> {
		await Promise.all([
			FileWriter.writeToFile(modelsFilePath, this.generateModels(this.config)),
			FileWriter.writeToFile(routesFilePath, this.generateRoutes(this.config)),
		]);
	}
}

export class CrudTemplateGenerator extends TemplateGenerator {
	constructor(rawConfig: unknown) {
		super(rawConfig);
	}
}
