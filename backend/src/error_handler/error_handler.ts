// src/global-error-handler.ts

import { APIError } from "better-auth";
import { DrizzleError, DrizzleQueryError } from "drizzle-orm";
import Elysia, { type ValidationError, StatusMap } from "elysia";

import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { AppError, _BetterAuthError, isAppError } from "./error_types";
import {
	type BackendErrorFormat,
	backendErrorFormatSchema,
	encodeElysiaValidationError,
	encodeNormalBackendError,
} from "./typebox_types";

export const globalErrorModels = new Elysia({
	name: "global-error-models",
}).model("backendErrorFormat", backendErrorFormatSchema);

StatusMap;

export const globalErrorHandler = new Elysia({
	name: "global-error-handler",
})
	.use(globalErrorModels)
	.error({ APP_ERROR: AppError, API_ERROR: APIError })
	.guard({
		as: "global",
		response: {
			400: "backendErrorFormat",
			401: "backendErrorFormat",
			403: "backendErrorFormat",
			404: "backendErrorFormat",
			409: "backendErrorFormat",
			422: "backendErrorFormat",
			429: "backendErrorFormat",
			500: "backendErrorFormat",
			502: "backendErrorFormat",
		},
	})
	.use(optionalAuthPlugin) // for getting user if available for logging purposes
	.onError(
		{ as: "global" },
		({ code, error, set, request, user, status }): BackendErrorFormat => {
			if (code === "VALIDATION") {
				const cleanErrors = encodeElysiaValidationError(error as ValidationError); // encodes the validation error into a structured format the method needs ValidationError but type is Readonly<ValidationError> so we need to cast it to ValidationError
				set.status = 422;
				console.table(cleanErrors.validationErrors);
				return cleanErrors;
			}

			if (isAppError(error)) {
				set.status = error.status; // we are unaware of the status code, so we set it to the status code of the AppError
				console.table(error.toLogInput());
				return encodeNormalBackendError(error.message);
			}

			if (code == "API_ERROR") {
				// wraps the APIError into a BetterAuthError to provide more context and logging
				const betterAuthError = new _BetterAuthError(error, {
					user: user?.errorContext,
					route: request.url,
				});

				set.status = 502;
				return encodeNormalBackendError(betterAuthError.message);
			}

			// For all other errors, we return a generic internal server error message
			set.status = 500;

			if (error instanceof DrizzleError) {
				console.log(`
Error in the drizzle, 
Message: ${error.message}
cause: ${JSON.stringify(error.cause)}
Stack: ${error.stack}
					`);
			}

			if (error instanceof DrizzleQueryError) {
				console.log(`
Error in the drizzle query, 
Message: ${error.message}
cause: ${JSON.stringify(error.cause)}
params: ${JSON.stringify(error.params)}
Stack: ${error.stack}
					`);
			}

			return encodeNormalBackendError(
				`Internal server error ${typeof error} occurred.${JSON.stringify(error)}`,
			);
		},
	);
