import { LikeableTemplateGenerator } from "./likeable_service_generators";
import { CrudTemplateGenerator } from "./template_generator";

export class AdminProvidedTemplateGenerator extends CrudTemplateGenerator {
	constructor(name: string) {
		super(name);
	}

	override get nonLoggedRoutesTemplate(): string {
		return (
			super.nonLoggedRoutesTemplate +
			`
		async getFeatured() {
			const eden = await getEden();
			const result = await eden.${this.modelName}.featured.get();
			return result;
		},
		`
		);
	}
}

export class AdminProvidedLikeableTemplateGenerator extends LikeableTemplateGenerator {
	constructor(name: string) {
		super(name);
	}
	override get nonLoggedRoutesTemplate(): string {
		return (
			super.nonLoggedRoutesTemplate +
			`
		async getFeatured() {
			const eden = await getEden();
			const result = await eden.${this.modelName}.featured.get();
			return result;
		},
		`
		);
	}
}
