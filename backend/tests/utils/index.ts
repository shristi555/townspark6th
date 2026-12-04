import { type BetterAuthUserType, betterAuthUserResponseSchema } from "@/auth/typebox-types";
import { expect } from "bun:test";
import type { Static, TSchema } from "elysia";
import type { AppEden } from "./get_actors";
import type { EdenResponse, StatusInput } from "./matchers";

export * from "../guide/guide_utils";
export * from "./db_utils";
export * from "./get_actors";
export * from "./utils";
export * from "./validation_utils";

export async function getUserSession(client: AppEden): Promise<BetterAuthUserType> {
  const session = await client.auth.me.get();
  expect(session, "The logged user must get the session").toBeSuccessful(
    betterAuthUserResponseSchema,
  );

  return session.data as BetterAuthUserType;
}

export function ensureValidData<T extends TSchema>(
  schema: T,
  response: EdenResponse,
  status?: StatusInput,
): Static<T> {
  expect(response, "The response must be valid").toBeSuccessful(schema, status);

  if (!response.data) {
    throw new Error("Expected response.data to be defined when the response is successful.");
  }

  return response.data as Static<T>;
}
