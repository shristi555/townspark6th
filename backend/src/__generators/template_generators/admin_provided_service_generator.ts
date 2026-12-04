import { LikeableTemplateGenerator } from "./likeable_service_generators";
import { type PluginsConfig, CrudTemplateGenerator } from "./template_generator";

export class AdminProvidedTemplateGenerator extends CrudTemplateGenerator {
	constructor(rawConfig: unknown) {
		super(rawConfig);
	}

	override get pluginsConfig(): PluginsConfig {
		return {
			...super.pluginsConfig,
			onlyLogged: ["adminOnlyProtection"],
		};
	}

	override get nonLoggedRoutes(): string {
		const mainRoutes = super.nonLoggedRoutes;
		const template = `
.get(
		"/featured",
		async ({ user, status }) => {
			const data = await ${this.namesConfig.service}.getFeaturedItems(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forFeatured,
			response: {
				200: "${this.crudModelNamesMap.forSelectAll}",
			},
		},
	)
	`;
		return mainRoutes + template;
	}
}

export class AdminProvidedLikeableTemplateGenerator extends LikeableTemplateGenerator {
	constructor(rawConfig: unknown) {
		super(rawConfig);
	}

	override get pluginsConfig(): PluginsConfig {
		return {
			...super.pluginsConfig,
			onlyLogged: ["adminOnlyProtection"],
		};
	}

	override get nonLoggedRoutes(): string {
		const mainRoutes = super.nonLoggedRoutes;
		const template = `
.get(
		"/featured",
		async ({ user, status }) => {
			const data = await ${this.namesConfig.service}.getFeaturedItems(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forFeatured,
			response: {
				200: "${this.crudModelNamesMap.forSelectAll}",
			},
		},
	)
	`;
		return mainRoutes + template;
	}
}
