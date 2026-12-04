import { TemplateGenerator } from "./template_generator";

/**
 * Likeable service needs no additional generics it is same mimick of TemplateGenerator
 * with just additional routes
 */
export class LikeableTemplateGenerator extends TemplateGenerator {
	constructor(name: string) {
		super(name);
	}

	override get loggedRouteTemplate(): string {
		const mainLoggedRoutes = super.loggedRouteTemplate;

		const likeableRoutes = `
async toggleLike(id: string) {
  const eden = await getEden();
  return await eden.${this.modelName}
    .like({
      id,
    })
    .patch();
},
    `;
		return mainLoggedRoutes + likeableRoutes;
	}
}
