import { FileWriter } from "../file_scanners";
import { capitalize } from "./validator_utils";
import type { CrudModelNamesMap } from "./validators/base";

export type OperationType =
	| "Insert"
	| "Update"
	| "SearchFilter"
	| "Select"
	| "SelectAll"
	| "SelfSelect";

export abstract class TemplateGenerator {
	readonly modelName: string;

	constructor(name: string) {
		this.modelName = name;
	}

	get pascalCaseModelName(): string {
		return capitalize(this.modelName);
	}
	get serviceName(): string {
		return `${this.pascalCaseModelName}Service`;
	}

	/**
	 * Returns the model to be used for each of the operation in the curd service
	 */
	get typesName(): CrudModelNamesMap {
		return {
			forInsert: `${this.pascalCaseModelName}Insert`,
			forUpdate: `${this.pascalCaseModelName}Update`,
			forSelect: `${this.pascalCaseModelName}Select`,
			forSelfSelect: `${this.pascalCaseModelName}SelfSelect`,
			forSelectAll: `${this.pascalCaseModelName}Array`,
			forSearchFilter: `${this.pascalCaseModelName}SearchFilter`,
		};
	}

	get nonLoggedRoutesTemplate(): string {
		const frontendTemplate = `
async search(searchFilters: ${this.typesName.forSearchFilter} ) {
	const eden = await getEden();

	const result = await eden.${this.modelName}.get({
		query: searchFilters,
	});

	return result;
},

async getByid(id: string) {
	const eden = await getEden();
	const result = await eden
		.${this.modelName}({
			id,
		})
		.get();

	return result;
}, 

async getAllForSitemap() {
		const eden = await getEden();
		const result = await eden.${this.modelName}.sitemap.get();
		return result;
},
  `;

		return frontendTemplate;
	}

	get loggedRouteTemplate(): string {
		const frontendTemplate = `
async create(data: ${this.typesName.forInsert}) {
	const eden = await getEden();
	const result = await eden.${this.modelName}.post(data);

	return result;
},

async  update(id: string, data: ${this.typesName.forUpdate}) {
	const eden = await getEden();
	const result = await eden
		.${this.modelName}({
			id,
		})
		.patch(data);

	return result;
},

async delete(id: string) {
	const eden = await getEden();
	const result = await eden
		.${this.modelName}({
			id,
		})
		.delete();
	return result;
},

async selfSelect() {
	const eden = await getEden();
	const result = await eden.${this.modelName}.self.get();
	return result;
},
`;

		return frontendTemplate;
	}

	get adminRoutesTemplate(): string {
		const frontendTemplate = `
async adminDelete(id: string, data: AdminDeleteRequest) {
	const eden = await getEden();
	const result = await eden.${this.modelName}["admin-delete"]({ id }).delete(data);
	return result;
},
		`;
		return frontendTemplate;
	}

	get generatedSearchFilterName(): string {
		return `z${capitalize(this.modelName)}SearchFilter`;
	}

	get topLevelImports(): string {
		return `
import { getEden } from "@api/client";
import { ${this.generatedSearchFilterName} } from "@api/generated/zod.gen";		
		`;
	}

	get searchOptionsCode(): string {
		const template = `
export const ${this.modelName}SearchFieldOptions = ${this.generatedSearchFilterName}.shape.searchField
	.unwrap()
	.unwrap().options;

export const ${this.modelName}OrderByOptions = ${this.generatedSearchFilterName}.shape.orderByField.unwrap().unwrap().options;

export { sortDirectionOptions } from "@consts";
	`;

		return template;
	}

	get serviceCode(): string {
		const template = `
${this.topLevelImports}

export const ${this.serviceName} = {
${this.nonLoggedRoutesTemplate}
${this.loggedRouteTemplate}
${this.adminRoutesTemplate}
}

${this.searchOptionsCode}
`;
		return template;
	}

	async saveCode(path: string): Promise<void> {
		await FileWriter.writeToFile(path, this.serviceCode);
	}
}

export class CrudTemplateGenerator extends TemplateGenerator {
	constructor(name: string) {
		super(name);
	}
}
