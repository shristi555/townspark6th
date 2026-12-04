import { authPlugin, optionalAuthPlugin } from "@/route-macros/auth-macro";
import Elysia from "elysia";
import { privateImageStorage, publicImageStorage } from "./storage_service";

const cdnUrl = process.env.CDN_URL;
if (!cdnUrl) {
  console.error(
    "CDN_URL is missing from environment variables. This variable is required to construct the CDN URL for media.",
  );
  process.exit(1);
}

export const mediaRoutes = new Elysia({
  prefix: "/media",
  tags: ["Media Routes"],
})
  .use(optionalAuthPlugin)
  .get("/public/*", async ({ params, redirect }) => {
    const storageKey = `${params["*"]}`;
    const url = `${cdnUrl}/${storageKey}`;

    if (!(await publicImageStorage.exists(storageKey))) {
      return new Response("Ohh no! File not found", { status: 404 });
    }

    return redirect(url, 307); // temporary redirect to the CDN URL for development

    // return redirect(url, 308); // Permanent redirect to the CDN URL, public item need no checking
  })
  .get("/vault/*", async ({ params, user, redirect, set }) => {
    const storageKey = `${params["*"]}`;

    const url = await privateImageStorage.getPresignedUrl(storageKey, user);
    set.headers["Cache-Control"] = "private, max-age=3600";
    return redirect(url, 302);
  });
