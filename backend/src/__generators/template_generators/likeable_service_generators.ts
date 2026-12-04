import { TemplateGenerator } from "./template_generator";

/**
 * Likeable service needs no additional generics it is same mimick of TemplateGenerator
 * with just additional routes
 */
export class LikeableTemplateGenerator extends TemplateGenerator {
	constructor(rawConfig: unknown) {
		super(rawConfig);
	}

	override get loggedRoutes(): string {
		const mainLoggedRoutes = super.loggedRoutes;

		const likeableRoutes = `
.patch(
    "/like/:id",
    async ({ params, user, status }) => {
      const data = await ${this.namesConfig.service}.toggleLike(params.id, user);
      return status(200, data);
    },
    {
      detail: openApiDetails.forToggleLike,
      response: {
        200: "toggleLikeResponse",
      },
    },
  )
    `;
		return mainLoggedRoutes + likeableRoutes;
	}
}
