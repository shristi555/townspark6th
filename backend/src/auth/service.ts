import { auth } from "./better-auth-config";
import type { AuthSession } from "./typebox-types";

async function getSession(headers: Headers): Promise<AuthSession | undefined> {
  const session = await auth.api["getSession"]({
    headers: headers,
  });

  if (!session) {
    return undefined;
  }

  return session as AuthSession;
}

export const authService = {
  getSession,
};
