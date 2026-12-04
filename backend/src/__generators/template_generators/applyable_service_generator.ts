import { TemplateGenerator } from "./template_generator";

export class ApplyableTemplateGenerator extends TemplateGenerator {
	constructor(rawConfig: unknown) {
		super(rawConfig);
	}

	override get insertRouteTemplate(): string {
		return `
  .post(
    "/",
    async ({ user, body, status }) => {
      const data = await ${this.namesConfig.service}.insert(body, user);
      return status(201, data);
    },
    {
      detail: openApiDetails.forInsert,
      body: "${this.crudModelNamesMap.forInsert}",
      response: {
        201: "${this.crudModelNamesMap.forSelfSelect}",
      },
      parse: "multipart/form-data",
    },
  )
`;
	}
	override get loggedRoutes(): string {
		const mainLoggedRoutes = super.loggedRoutes;

		const selfSelectRoute = `
  .get(
    "/mine",
    async ({ user }) => {
      const data = await ${this.namesConfig.service}.selfSelect(user);
      return data;
    },
    {
      detail: openApiDetails.forSelfSelect,
      response: {
        200: "${this.crudModelNamesMap.forSelfSelect}",
      },
    },
  )
    `;

		return mainLoggedRoutes + selfSelectRoute;
	}

	override get adminOnlyRoutesPlugins(): string[] {
		return super.adminOnlyRoutesPlugins.concat([this.namesConfig.elysiaModels]);
	}

	override get adminRoutes(): string {
		const mainAdminRoutes = super.adminRoutes;

		const applicationReviewRoute = `
  .post(
    "/review-application/:id",
    async ({ params, body, user }) => {
      const data = await ${this.namesConfig.service}.reviewApplication(params.id, body, user);
      return data;
    },
    {
      detail: openApiDetails.forApplicationReview,
      body: "adminApplicationReview",
      response: {
        200: "adminApplicationReviewResponse",
      },
    },
  )
  .get(
    "/application/:id",
    async ({ params, user, status }) => {
      const data = await ${this.namesConfig.service}.adminSelect(params.id, user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forAdminSelect,
      response: {
        200: "${this.crudModelNamesMap.forSelfSelect}",
      },
    },
  )

  `;
		return mainAdminRoutes + applicationReviewRoute;
	}
}
