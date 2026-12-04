import { TemplateConfigValidator } from "./base";

export class _CrudTemplateValidator extends TemplateConfigValidator {
	get configName(): string {
		return "crud_service_config";
	}
}
export const CrudTemplateValidator = new _CrudTemplateValidator();

export class _LikeableTemplateValidator extends _CrudTemplateValidator {
	override get configName(): string {
		return "likeable_service_config";
	}
}
export const LikeableTemplateValidator = new _LikeableTemplateValidator();

class _ApplyableTemplateValidator extends TemplateConfigValidator {
	override get configName(): string {
		return "applyable_service_config";
	}
}

export const ApplyableTemplateValidator = new _ApplyableTemplateValidator();

export class _AdminProvidedTemplateValidator extends _CrudTemplateValidator {
	override get configName(): string {
		return "admin_provided_service_config";
	}
}
export const AdminProvidedTemplateValidator = new _AdminProvidedTemplateValidator();

class _AdminProvidedLikeableTemplateValidator extends _LikeableTemplateValidator {
	override get configName(): string {
		return "admin_provided_likeable_service_config";
	}
}
export const AdminProvidedLikeableTemplateValidator = new _AdminProvidedLikeableTemplateValidator();
