import { APIError } from "better-auth";
import Elysia from "elysia";

import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import {
	AppError,
	_BadRequestError,
	_BetterAuthError,
	_NotFoundError,
	_PayloadValidationError,
	toAppError,
} from "./error_types";
import { type BackendErrorFormat, backendErrorElysiaModels } from "./typebox_types";

export const globalErrorHandler = new Elysia({
	name: "global-error-handler",
})
	.use(backendErrorElysiaModels)
	.error({ APP_ERROR: AppError, API_ERROR: APIError })
	.use(optionalAuthPlugin)
	.onError({ as: "global" }, ({ code, error, route, set, request, user }): BackendErrorFormat => {
		const userContext = user?.errorContext ? { user: user.errorContext } : undefined;
		let appError: AppError;

		switch (code) {
			case "VALIDATION":
				appError = new _PayloadValidationError(error, userContext);
				break;
			case "NOT_FOUND":
				appError = new _NotFoundError("Route not found.", userContext);
				break;
			case "PARSE":
				appError = new _BadRequestError("Invalid request body.", {
					...userContext,
					cause: error,
				});
				break;
			case "APP_ERROR":
				appError = (error as AppError).withContext(userContext);
				break;
			case "API_ERROR":
				appError = new _BetterAuthError(error, userContext);
				break;
			default:
				appError = toAppError(error, userContext);
				break;
		}

		appError.log(route, request);
		set.status = appError.status;

		return appError.toClientPayload();
	});
