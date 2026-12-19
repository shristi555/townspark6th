import Elysia, { t } from "elysia";

import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { privateImageStorage, publicImageStorage } from "./storage_service";

const cdnUrl = process.env.CDN_URL;
if (!cdnUrl) {
  console.error(
    "CDN_URL is missing from environment variables. This variable is required to construct the CDN URL for media.",
  );
  process.exit(1);
}

const storageKeySchema = t.Object({
  storageKey: t.String({
    description: "The storage key of the media file.",
    examples: ["/images/abc123.jpg", "/user/avatars/123/xyz789.png"],
  }),
});

export const mediaRoutes = new Elysia({
  prefix: "/media",
  tags: ["Media Routes"],
})
  .use(optionalAuthPlugin)
  .model("StorageKeyParam", storageKeySchema)
  .get(
    "/public/:storageKey",
    async ({ params, redirect }) => {
      const storageKey = `${params.storageKey}`;
      const url = `${cdnUrl}/${storageKey}`;

      if (!(await publicImageStorage.exists(storageKey))) {
        return new Response("Ohh no! File not found", { status: 404 });
      }

      return redirect(url, 307); // temporary redirect to the CDN URL for development
    },
    {
      params: "StorageKeyParam",
      detail: {
        tags: ["Media Routes"],
        description:
          "Redirects to the public media file on the CDN. If the file does not exist, returns a 404 error.",
        operationId: "getPublicMedia",
      },
    },
  )
  .get(
    "/vault/:storageKey",
    async ({ params, user, redirect, set }) => {
      const storageKey = `${params.storageKey}`;
      const url = privateImageStorage.getPresignedUrl(storageKey, user);
      set.headers["Cache-Control"] = "private, max-age=3600";
      return redirect(url, 302);
    },
    {
      params: "StorageKeyParam",
      detail: {
        tags: ["Media Routes"],
        description:
          "Redirects to the private media file on the CDN. If the file does not exist, returns a 404 error, (Must be logged in and the file must belong to the user).",
        operationId: "getPrivateMedia",
      },
    },
  );
