import { type MatcherResult, type StatusInput, fail, ok, resolveStatus } from "./helpers";

export function checkStatus(actual: number, expected: StatusInput): MatcherResult {
  const code = resolveStatus(expected);
  const label = typeof expected === "number" ? `${code}` : `${expected} (${code})`;

  return actual === code
    ? ok(() => `expected status not to be ${label}, but received ${actual}`)
    : fail(() => `expected status ${label}, but received ${actual}`);
}
