import { type TSchema, getSchemaValidator } from "elysia";

export async function buildFile(path: string): Promise<File> {
  const bunFile = await Bun.file(path);
  return new File([await bunFile.bytes()], bunFile.name ?? "test.png", {
    type: bunFile.type,
    lastModified: bunFile.lastModified,
  });
}

export async function buildTestImageFile(): Promise<File> {
  const bunFile = Bun.file("tests/assets/real_image.png");
  return new File([await bunFile.bytes()], bunFile.name ?? "test.png", {
    type: bunFile.type,
    lastModified: bunFile.lastModified,
  });
}

export async function buildTestImageArray(count: number): Promise<File[]> {
  const buildPromises = Array.from({ length: count }, () => buildTestImageFile());

  const files = await Promise.all(buildPromises);
  return files;
}

export function buildUrl(path: string, queryParams?: Record<string, string>): string {
  const url = new URL(path, "http://localhost:3000");
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }
  return url.toString();
}

export type FormDataMap = Record<string, string | File | (string | File)[]>;

export function buildFormData(formDataMap: FormDataMap): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(formDataMap)) {
    if (Array.isArray(value)) {
      value.forEach((item) => formData.append(key, item));
    } else {
      formData.append(key, value);
    }
  }
  return formData;
}

export function buildRequest(url: string, body: RequestInit): Request {
  return new Request(buildUrl(url), body);
}

export function buildMultiPartRequest(
  url: string,
  formDataMap: FormDataMap,
  options?: Omit<RequestInit, "body" | "method">,
): Request {
  const formData = buildFormData(formDataMap);
  return new Request(buildUrl(url), {
    method: "POST",
    body: formData,
    ...options,
  });
}

export function getCookieValue(response: Response, cookieName: string): string | undefined {
  const cookies = response.headers.getSetCookie();

  for (const cookie of cookies) {
    // Only take the "name=value" pair before the first semicolon
    const [pair] = cookie.split(";");
    if (!pair) continue;

    // Split only on the first "=" so values with "=" are preserved
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;

    const name = pair.slice(0, eqIndex).trim();
    const value = pair.slice(eqIndex + 1).trim();

    if (name === cookieName) {
      return value;
    }
  }

  return undefined;
}

export async function testResponseType<T extends TSchema>(
  response: Response,
  schema: T,
): Promise<boolean> {
  if (!response.ok) {
    throw new Error(`Response returned with status ${response.type}`);
  }

  const validator = getSchemaValidator(schema);

  const data = await response.json();

  const result = validator.Check(data);

  if (!result) {
    const decoded = validator.Decode(data);

    console.error(
      "Response data does not match the schema:",
      "Recived data:",
      JSON.stringify(data, null, 2),
      "\n\n",
      "Decoded data:",
      JSON.stringify(decoded, null, 2),
    );
  }

  return result;
}
