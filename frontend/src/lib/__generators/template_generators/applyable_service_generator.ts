import { TemplateGenerator } from "./template_generator";

export class ApplyableTemplateGenerator extends TemplateGenerator {
	constructor(name: string) {
		super(name);
	}

	// override get adminRoutesTemplate(): string {
	// 	const mainAdminRoutes = super.adminRoutesTemplate;

	// 	const applicationReviewRoute = `
	// .post(
	//   "/review-application/:id",
	//   async ({ params, body, user }) => {
	//     const data = await ${this.namesConfig.service}.reviewApplication(params.id, body, user);
	//     return data;
	//   },
	//   {
	//     detail: openApiDetails.forApplicationReview,
	//     body: "adminApplicationReview",
	//     response: {
	//       200: "adminApplicationReviewResponse",
	//     },
	//   },
	// )
	// .get(
	//   "/application/:id",
	//   async ({ params, user, status }) => {
	//     const data = await ${this.namesConfig.service}.adminSelect(params.id, user);
	//     return status(200, data);
	//   },
	//   {
	//     detail: openApiDetails.forAdminSelect,
	//     response: {
	//       200: "${this.typesName.forSelfSelect}",
	//     },
	//   },
	// )

	// `;
	// 	return mainAdminRoutes + applicationReviewRoute;
	// }
}
