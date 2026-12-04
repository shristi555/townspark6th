import type { UserSignup } from "@/auth/typebox-types";
import { type PossibleAuthRole, possibleUserRoles } from "@/auth/user_class";
import { type App, app } from "@/index";
import { db } from "@database/db";
import { user } from "@database/tables";
import { type Treaty, treaty } from "@elysia/eden";
import { eq } from "drizzle-orm";
import { ensureUserEmailAvailable } from "./db_utils";
import { buildTestImageFile } from "./utils";

export type AppEden = Treaty.Create<App>;

// non logged user has no headers as there is no cookies to pass to better auth
export const nonLoggedClient: AppEden = treaty(app);
// export type ClientRoles = PossibleAuthRole | "normal" | "secondary"; // non logged user is also a role, but it has no cookies

export const possibleClientRoles = [...possibleUserRoles, "normal", "secondary"] as const;
export type ClientRoles = (typeof possibleClientRoles)[number];

export type Clients = Record<ClientRoles, AppEden>;

function buildEmail(role: string, testName: string): string {
  return `${testName}123@${role}.com`;
}

// ensuring per role email ensure tests does not collides with each other at all
async function getCredentialsForRole(role: ClientRoles, testName: string): Promise<UserSignup> {
  const email = buildEmail(role, testName);
  const name = `${role} User`;
  const password = "P@ssw0rd123";
  const image = await buildTestImageFile();

  return { email, name, password, image };
}

export async function cleanUserFromDb(role: ClientRoles, testName: string): Promise<void> {
  const email = buildEmail(role, testName);
  await ensureUserEmailAvailable(email);
}

export function createCookieTreatyClient(targetApp: App = app): AppEden {
  const cookieJar = new Map<string, string>();

  return treaty(targetApp, {
    headers() {
      if (cookieJar.size === 0) return {};
      const cookieHeader = Array.from(cookieJar.entries())
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
      return { Cookie: cookieHeader };
    },
    onResponse(response) {
      const setCookies = response.headers.getSetCookie?.() ?? [];
      for (const rawCookie of setCookies) {
        const [pair, ...attributes] = rawCookie.split(";");
        if (!pair) continue;

        const eqIndex = pair.indexOf("=");
        if (eqIndex === -1) continue;

        const name = pair.slice(0, eqIndex).trim();
        const value = pair.slice(eqIndex + 1).trim();

        const isExpired = attributes.some((attr) => {
          const lower = attr.trim().toLowerCase();
          return lower === "max-age=0" || lower.startsWith("expires=thu, 01 jan 1970");
        });

        if (!value || isExpired) {
          cookieJar.delete(name);
        } else {
          cookieJar.set(name, value);
        }
      }
    },
  });
}

async function getUserClient(role: ClientRoles, testName: string): Promise<AppEden> {
  if (role === "normal") {
    return nonLoggedClient;
  }

  const credentials = await getCredentialsForRole(role, testName);

  await ensureUserEmailAvailable(credentials.email); // ensure the email is available before creating a new user
  const client = createCookieTreatyClient(); // this creates a new no logged user
  // we signup and it auto puts headers which makes it a logged user
  const { error } = await client.auth.signup.post(credentials);

  if (error) {
    throw new Error(`Failed to signup user: ${error.value}`);
  }

  if (role === "admin") {
    await promoteToAdmin(credentials.email);
  }

  return client;
}

async function promoteToAdmin(email: string): Promise<void> {
  const condition = eq(user.email, email);
  const newRole: PossibleAuthRole = "admin";
  await db.update(user).set({ role: newRole }).where(condition);
}

export async function getClients(testName: string): Promise<Clients> {
  return {
    normal: nonLoggedClient,
    user: await getUserClient("user", testName),
    admin: await getUserClient("admin", testName),
    secondary: await getUserClient("secondary", testName),
  };
}
