import { StatusMap } from "elysia";

export type PossibleStatuses = keyof typeof StatusMap;
export type StatusInput = PossibleStatuses | number;

export type EdenResponse = {
  data: unknown;
  error: unknown;
  status: number;
};

export type MatcherResult = {
  pass: boolean;
  message: () => string;
};

export type ParsedCookie = {
  name: string;
  value: string;
  cleared: boolean;
};

// --- Type Guards & Utilities ---

export const format = (val: unknown): string => JSON.stringify(val, null, 2);

export const ok = (negatedMsg: () => string): MatcherResult => ({
  pass: true,
  message: negatedMsg,
});
export const fail = (msg: () => string): MatcherResult => ({ pass: false, message: msg });

export const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === "object" && val !== null;

export const isEdenResponse = (val: unknown): val is EdenResponse =>
  isRecord(val) && typeof val.status === "number" && "data" in val && "error" in val;

export const resolveStatus = (expected: StatusInput): number =>
  typeof expected === "number" ? expected : StatusMap[expected];

export const toArray = (val: string | string[]): string[] => (Array.isArray(val) ? val : [val]);
