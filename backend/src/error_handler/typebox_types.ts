import Elysia, { type Static, type TSchema, t } from "elysia";
export * from "./error_encoder";

// makes reference pointer to other schema, so that we can reuse the schema in other schemas
function Ref<T extends TSchema>(schema: T) {
  if (!schema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  return t.Unsafe<Static<T>>(t.Ref(schema.$id!));
}

function optionalString(description: string, examples?: string[]) {
  return t.Optional(t.String({ description, examples }));
}

function stringSchema(description: string, examples?: string[]) {
  return t.String({ description, examples });
}

function unknownSchema(description: string) {
  return t.Optional(t.Unknown({ description }));
}

export const fieldErrorSchema = t.Object(
  {
    name: stringSchema("The name of the field that failed validation", [
      "email",
      "password",
      "username",
    ]),
    message: t.String({
      description: "The validation error message",
      examples: ["Invalid email format", "Password must be at least 8 characters long"],
    }),
    originalMessage: optionalString("The original error message from the validation library"),
    originalSummary: optionalString(
      "The original summary given by the elysia validatior before we transformed it, (in most cases it is same as message)",
    ),
    originalPath: optionalString(
      "The original error path, (this is openapi compaitable path like, /email)",
      ["/email"],
    ),
    originalExpected: unknownSchema("the expected type of content"),
    originalReceived: unknownSchema("The recieved content"),
    // Added optional type code so RHF criteriaMode="all" can group by error type
    type: optionalString("The type of error "),
  },
  {
    $id: "FieldError",
    title: "FieldError",
  },
);

export type FieldError = Static<typeof fieldErrorSchema>;

// reference needs a concrete schema with id
// we must make a concrete schema with $id and then reference it in other schemas
// this schema must be exported and referenced in the elysia model or else it will not be included in the openapi spec
// and the code generator will crash because it will not find the schema in the openapi spec
export const fieldErrorArraySchema = t.Array(Ref(fieldErrorSchema), {
  description: "Array of validation errors for each field",
  $id: "FieldErrorArray",
  title: "FieldErrorArray",
});

export const unprocessableEntityResponseSchema = Ref(fieldErrorArraySchema);

export type UnprocessableEntityError = Static<typeof unprocessableEntityResponseSchema>;

export const normalBackendErrorResponseSchema = t.String({
  description: "the message of error",
  $id: "NormalBackendError",
  title: "NormalBackendError",
});
export type BackendErrorMessage = Static<typeof normalBackendErrorResponseSchema>;

/**
 * THis is the consistent backend error format
 * no matter what error is we always return this format and this format only
 */
export const backendErrorFormatSchema = t.Object(
  {
    message: Ref(normalBackendErrorResponseSchema), // always given
    validationErrors: Ref(fieldErrorArraySchema), // always given
  },
  {
    $id: "BackendErrorFormat",
    title: "BackendErrorFormat",
    description:
      "The consistent backend error format, no matter what error is we always return this format and this format only",
  },
);

export type BackendErrorFormat = Static<typeof backendErrorFormatSchema>;

export const backendErrorElysiaModels = new Elysia({
  name: "backend-error-elysia-models",
})
  .model({
    FieldError: fieldErrorSchema,
    FieldErrorArray: fieldErrorArraySchema,
    UnprocessableEntityError: unprocessableEntityResponseSchema,
    NormalBackendError: normalBackendErrorResponseSchema,
    BackendErrorFormat: backendErrorFormatSchema,
  })
  .guard({
    as: "global",
    response: {
      400: "BackendErrorFormat",
      401: "BackendErrorFormat",
      403: "BackendErrorFormat",
      404: "BackendErrorFormat",
      409: "BackendErrorFormat",
      422: "BackendErrorFormat",
      429: "BackendErrorFormat",
      500: "BackendErrorFormat",
      501: "BackendErrorFormat",
      502: "BackendErrorFormat",
      503: "BackendErrorFormat",
    },
  });
