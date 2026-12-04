import type { TSchema } from "@sinclair/typebox";

import { checkStatus } from "./common";
import { type MatcherResult, type StatusInput, fail, format, ok, toArray } from "./helpers";
import { checkSchema } from "./schema_matcher";

export type ResponseSatisfyOptions = {
  toBeSuccess?: boolean;
  withCookies?: string | string[];
  withoutCookies?: string | string[];
  toBeRedirected?: boolean;
  toRedirectTo?: string | RegExp;
  bodyType?: TSchema;
  contentType?: string;
  withHeaders?: Record<string, string | RegExp>;
};

type ParsedCookie = {
  name: string;
  value: string;
  cleared: boolean;
};

function parseSetCookies(res: Response): Map<string, ParsedCookie> {
  const cookies = new Map<string, ParsedCookie>();

  for (const header of res.headers.getSetCookie()) {
    const [pair, ...rawAttrs] = header.split(";").map((s) => s.trim());
    if (!pair) continue;

    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) continue;

    const name = pair.slice(0, eqIdx).trim();
    const value = pair.slice(eqIdx + 1).trim();

    const attrs = rawAttrs.map((a) => a.toLowerCase());
    const maxAgeZero = attrs.some((a) => a === "max-age=0" || a.startsWith("max-age=-"));
    const cleared = value === "" || maxAgeZero;

    cookies.set(name, { name, value, cleared });
  }

  return cookies;
}
function checkCookie(res: Response, cookieName: string): MatcherResult {
  const cookies = parseSetCookies(res);
  const cookie = cookies.get(cookieName);

  if (!cookie) {
    return fail(
      () =>
        `expected cookie "${cookieName}" to be set, but Set-Cookie only had: [${[...cookies.keys()].join(", ")}]`,
    );
  }

  if (cookie.cleared) {
    return fail(
      () =>
        `expected cookie "${cookieName}" to be set with a value, but it was cleared (empty or Max-Age<=0)`,
    );
  }

  return ok(
    () => `expected cookie "${cookieName}" not to be set, but found value "${cookie.value}"`,
  );
}

export async function checkSatisfy(
  received: unknown,
  status: StatusInput,
  options: ResponseSatisfyOptions = {},
): Promise<MatcherResult> {
  if (!(received instanceof Response)) {
    return fail(() => `expected a native Web Response, but received:\n${format(received)}`);
  }

  // 1. Status
  const statusCheck = checkStatus(received.status, status);
  if (!statusCheck.pass) return statusCheck;

  // 2. Success (2xx) expectation
  if (options.toBeSuccess !== undefined) {
    if (received.ok !== options.toBeSuccess) {
      return fail(
        () =>
          `expected response.ok to be ${options.toBeSuccess}, but received status ${received.status}`,
      );
    }
  }

  // 3. Required cookies
  if (options.withCookies !== undefined) {
    for (const name of toArray(options.withCookies)) {
      const cookieCheck = checkCookie(received, name);
      if (!cookieCheck.pass) return cookieCheck;
    }
  }

  // 4. Forbidden / cleared cookies
  if (options.withoutCookies !== undefined) {
    const cookies = parseSetCookies(received);
    for (const name of toArray(options.withoutCookies)) {
      const cookie = cookies.get(name);
      if (cookie && !cookie.cleared) {
        return fail(
          () => `expected cookie "${name}" not to be set, but found value "${cookie.value}"`,
        );
      }
    }
  }

  // 5. Redirect checks (works for both redirect: "manual" and redirect: "follow")
  const location = received.headers.get("location");
  const isManualRedirect = received.status >= 300 && received.status < 400 && location !== null;
  const didRedirect = received.redirected || isManualRedirect;

  if (options.toBeRedirected !== undefined && didRedirect !== options.toBeRedirected) {
    return fail(
      () =>
        `expected response ${options.toBeRedirected ? "" : "not "}to be redirected, but status was ${received.status} (redirected=${received.redirected}, location=${format(location)})`,
    );
  }

  if (options.toRedirectTo !== undefined) {
    const target = isManualRedirect ? location : received.redirected ? received.url : null;

    if (target === null) {
      return fail(
        () =>
          `expected redirect to ${String(options.toRedirectTo)}, but response did not redirect (status ${received.status})`,
      );
    }

    const matches =
      typeof options.toRedirectTo === "string"
        ? target === options.toRedirectTo || target.endsWith(options.toRedirectTo)
        : options.toRedirectTo.test(target);

    if (!matches) {
      return fail(
        () =>
          `expected redirect target to match ${String(options.toRedirectTo)}, but got "${target}"`,
      );
    }
  }

  // 6. Content-Type & custom headers
  if (options.contentType !== undefined) {
    const actualCt = received.headers.get("content-type") ?? "";
    if (!actualCt.toLowerCase().includes(options.contentType.toLowerCase())) {
      return fail(
        () => `expected content-type to include "${options.contentType}", but got "${actualCt}"`,
      );
    }
  }

  if (options.withHeaders !== undefined) {
    for (const [header, expected] of Object.entries(options.withHeaders)) {
      const actual = received.headers.get(header);
      if (actual === null) {
        return fail(() => `expected header "${header}" to be present, but it was missing`);
      }

      const matches = typeof expected === "string" ? actual === expected : expected.test(actual);

      if (!matches) {
        return fail(
          () => `expected header "${header}" to match ${String(expected)}, but got "${actual}"`,
        );
      }
    }
  }

  // 7. Body schema check (only when expected to be successful)
  if (options.bodyType !== undefined && options.toBeSuccess !== false) {
    let body: unknown;
    try {
      body = await received.clone().json();
    } catch (err) {
      return fail(
        () =>
          `expected JSON response body to validate against schema, but parsing failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const schemaCheck = checkSchema(body, options.bodyType);
    if (!schemaCheck.pass) return schemaCheck;
  }

  return ok(() => `expected Response not to satisfy assertions, but all checks passed`);
}

export function checkHaveCookie(received: unknown, cookieName: string): MatcherResult {
  if (!(received instanceof Response)) {
    return fail(() => `expected a native Web Response, but received:\n${format(received)}`);
  }

  return checkCookie(received, cookieName);
}
